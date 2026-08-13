import { Router, type IRouter } from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";
import { ZipArchive } from "archiver";
import OpenAI from "openai";
import { CandidateDocumentStorage, CandidateStorage } from "../storage.js";

const router: IRouter = Router();

// ---------------------------------------------------------------------------
// Disk storage for uploaded candidate documents (local uploads dir).
// ---------------------------------------------------------------------------

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads", "candidate-documents");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().slice(0, 10) || "";
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) cb(null, true);
    else cb(new Error("Unsupported file type. Upload a PDF, PNG, JPEG, or WebP file."));
  },
});

// ---------------------------------------------------------------------------
// AI analysis result shape stored under candidate_documents.metadata.ai
// ---------------------------------------------------------------------------

interface ExtractedField {
  key: string; // e.g. idNumber, fullName, dateOfBirth, expiryDate
  label: string;
  value: string;
  profileField?: string; // nationalId | sssNumber | tinNumber | philhealthNumber | pagibigNumber
}

interface AiAnalysis {
  detectedType: string;
  matchesRequirement: boolean;
  confidence: number; // 0-100
  issues: string[];
  extractedFields: ExtractedField[];
  summary: string;
  source: "openai" | "simulated";
  analyzedAt: string;
}

const PROFILE_FIELD_KEYS = new Set([
  "nationalId",
  "sssNumber",
  "tinNumber",
  "philhealthNumber",
  "pagibigNumber",
]);

/** Mask an ID-like value for logs: keep last 3 chars. */
const maskValue = (v: string): string =>
  v.length <= 3 ? "***" : `${"*".repeat(Math.min(v.length - 3, 8))}${v.slice(-3)}`;

// ---------------------------------------------------------------------------
// OpenAI client (lazy) + deterministic simulated fallback
// ---------------------------------------------------------------------------

let openaiClient: OpenAI | null = null;
const getOpenAI = (): OpenAI | null => {
  if (openaiClient) return openaiClient;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  openaiClient = new OpenAI({ apiKey: key });
  return openaiClient;
};

const OPENAI_MODEL = process.env.OPENAI_VISION_MODEL || "gpt-4o-mini";

const ANALYSIS_JSON_SCHEMA = {
  name: "document_analysis",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      detectedType: {
        type: "string",
        description: "Short human-readable classification of what the document actually is (e.g. 'Philippine UMID card', 'Payslip', 'Birth certificate').",
      },
      matchesRequirement: {
        type: "boolean",
        description: "True only if the document plausibly satisfies the expected document type for this candidate.",
      },
      confidence: { type: "number", description: "Confidence 0-100 in the overall judgement." },
      issues: {
        type: "array",
        items: { type: "string" },
        description: "Human-readable problems (wrong document type, expired, country mismatch, unreadable, name mismatch). Empty when the document looks valid.",
      },
      extractedFields: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            key: { type: "string", description: "one of: idNumber, fullName, dateOfBirth, expiryDate, issueDate, issuingCountry, other" },
            label: { type: "string" },
            value: { type: "string" },
          },
          required: ["key", "label", "value"],
        },
      },
      summary: { type: "string", description: "One-sentence plain-language summary for the recruiter." },
    },
    required: ["detectedType", "matchesRequirement", "confidence", "issues", "extractedFields", "summary"],
  },
} as const;

/** Map extraction keys onto candidate profile columns based on the expected doc type. */
const profileFieldForDoc = (documentType: string, fieldKey: string): string | undefined => {
  if (fieldKey !== "idNumber") return undefined;
  const t = documentType.toLowerCase();
  if (t.includes("sss") || t.includes("social security")) return "sssNumber";
  if (t.includes("tin") || t.includes("tax")) return "tinNumber";
  if (t.includes("philhealth")) return "philhealthNumber";
  if (t.includes("pag-ibig") || t.includes("pagibig")) return "pagibigNumber";
  if (t.includes("valid id") || t.includes("government") || t.includes("national")) return "nationalId";
  return undefined;
};

/** Rasterize page 1 of a PDF to a PNG buffer; pass images through. */
const toImageDataUrl = async (filePath: string, mimeHint?: string | null): Promise<string> => {
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const isPdf =
    ext === ".pdf" || mimeHint === "application/pdf" || buf.subarray(0, 4).toString() === "%PDF";
  if (!isPdf) {
    const mime =
      ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
  }
  const { pdf } = await import("pdf-to-img");
  const doc = await pdf(buf, { scale: 2 });
  for await (const page of doc) {
    return `data:image/png;base64,${Buffer.from(page).toString("base64")}`;
  }
  throw new Error("PDF has no pages");
};

const runOpenAiAnalysis = async (
  imageDataUrl: string,
  ctx: { documentType: string; fullName?: string; dateOfBirth?: string; country?: string; workLocation?: string },
): Promise<AiAnalysis | null> => {
  const client = getOpenAI();
  if (!client) return null;
  try {
    const completion = await client.chat.completions.create({
      model: OPENAI_MODEL,
      temperature: 0,
      response_format: { type: "json_schema", json_schema: ANALYSIS_JSON_SCHEMA as any },
      messages: [
        {
          role: "system",
          content:
            "You are a pre-employment document verification assistant for a recruiting team. " +
            "Classify the uploaded document image, judge whether it satisfies the expected requirement for the candidate, " +
            "flag problems (wrong document type, expired document, issuing country inconsistent with the candidate's country/work location, unreadable, name mismatch), " +
            "and extract key fields (ID number, full name, date of birth, expiry date) exactly as printed. " +
            "Be strict: a payslip is not a government ID. If text is unreadable, say so instead of guessing.",
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                `Expected document type: ${ctx.documentType}\n` +
                `Candidate name: ${ctx.fullName || "unknown"}\n` +
                `Candidate date of birth: ${ctx.dateOfBirth || "unknown"}\n` +
                `Candidate country: ${ctx.country || "unknown"}\n` +
                `Work location: ${ctx.workLocation || "unknown"}\n` +
                "Analyze the attached document.",
            },
            { type: "image_url", image_url: { url: imageDataUrl, detail: "high" } },
          ],
        },
      ],
    });
    const raw = completion.choices?.[0]?.message?.content;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const extractedFields: ExtractedField[] = (parsed.extractedFields || []).map((f: any) => ({
      key: String(f.key || "other"),
      label: String(f.label || f.key || "Field"),
      value: String(f.value ?? ""),
      profileField: profileFieldForDoc(ctx.documentType, String(f.key || "")),
    }));
    return {
      detectedType: String(parsed.detectedType || "Unknown document"),
      matchesRequirement: Boolean(parsed.matchesRequirement),
      confidence: Math.max(0, Math.min(100, Math.round(Number(parsed.confidence) || 0))),
      issues: (parsed.issues || []).map((i: any) => String(i)),
      extractedFields,
      summary: String(parsed.summary || ""),
      source: "openai",
      analyzedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error("OpenAI document analysis failed:", err instanceof Error ? err.message : err);
    return null;
  }
};

/** Deterministic no-key fallback so the demo flows end-to-end without OPENAI_API_KEY. */
const simulatedAnalysis = (
  documentType: string,
  fileName: string,
  candidate: { fullName?: string | null; dateOfBirth?: string | null } | null,
): AiAnalysis => {
  const hash = crypto.createHash("md5").update(`${documentType}:${fileName}`).digest();
  const roll = hash[0] / 255; // deterministic 0..1
  const reject = roll > 0.85; // ~15% simulated rejections
  const t = documentType.toLowerCase();
  const idPrefix = t.includes("sss")
    ? "34"
    : t.includes("tax") || t.includes("tin")
      ? "45"
      : t.includes("philhealth")
        ? "12"
        : t.includes("pag-ibig") || t.includes("pagibig")
          ? "91"
          : "77";
  const digits = Array.from(hash.subarray(1, 6))
    .map((b) => String(b % 100).padStart(2, "0"))
    .join("");
  const idNumber = `${idPrefix}-${digits.slice(0, 7)}-${digits.slice(7, 8)}`;
  const extractedFields: ExtractedField[] = reject
    ? []
    : [
        {
          key: "idNumber",
          label: "ID Number",
          value: idNumber,
          profileField: profileFieldForDoc(documentType, "idNumber"),
        },
        { key: "fullName", label: "Full Name", value: candidate?.fullName || "—" },
        { key: "dateOfBirth", label: "Date of Birth", value: candidate?.dateOfBirth || "—" },
        { key: "expiryDate", label: "Expiry Date", value: `20${28 + (hash[6] % 4)}-0${1 + (hash[7] % 9)}-15` },
      ];
  return {
    detectedType: reject ? "Unrecognized / low-quality scan" : documentType,
    matchesRequirement: !reject,
    confidence: reject ? 35 + (hash[2] % 20) : 86 + (hash[3] % 12),
    issues: reject
      ? [
          "Document image is too blurry or does not match the expected type.",
          "Simulated result — configure OPENAI_API_KEY for real AI analysis.",
        ]
      : ["Simulated result — configure OPENAI_API_KEY for real AI analysis."],
    extractedFields,
    summary: reject
      ? `Simulated analysis could not confirm this file as a valid ${documentType}.`
      : `Simulated analysis: document appears to be a valid ${documentType}.`,
    source: "simulated",
    analyzedAt: new Date().toISOString(),
  };
};

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

/** Upload a document file for a candidate (multipart: file, documentType, mandatory, documentId?). */
router.post("/candidates/:candidateId/documents/upload", (req, res) => {
  upload.single("file")(req, res, async (err: unknown) => {
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Upload failed" });
      return;
    }
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: "No file provided" });
        return;
      }
      const candidate = await CandidateStorage.getById(req.params.candidateId);
      if (!candidate) {
        res.status(404).json({ error: "Candidate not found" });
        return;
      }
      const documentType = String(req.body.documentType || file.originalname);
      const mandatory = String(req.body.mandatory) === "true";
      const existingId = req.body.documentId ? String(req.body.documentId) : null;

      const base = {
        documentType,
        fileName: file.originalname,
        filePath: file.path,
        status: "Uploaded",
        verificationStatus: "unverified",
        uploadedAt: new Date(),
        metadata: { mimeType: file.mimetype, size: file.size },
      };
      let doc;
      if (existingId) {
        const existing = await CandidateDocumentStorage.getById(existingId);
        if (existing && existing.candidateId === req.params.candidateId) {
          doc = await CandidateDocumentStorage.update(existingId, base);
        }
      }
      if (!doc) {
        doc = await CandidateDocumentStorage.create({
          id: `doc-${crypto.randomUUID()}`,
          candidateId: req.params.candidateId,
          mandatory,
          category: "general",
          ...base,
        });
      }
      res.status(201).json(doc);
    } catch (e) {
      console.error("Error uploading candidate document:", e);
      res.status(500).json({ error: "Failed to upload document" });
    }
  });
});

/** Run AI analysis on a stored document; writes result to metadata.ai and updates status. */
/**
 * Load a document scoped to the candidate in the URL. Returns null (and sends
 * a 404) when the document does not exist or belongs to another candidate, so
 * a document can never be read or mutated through a different candidate's id.
 */
const getScopedDocument = async (
  candidateId: string,
  documentId: string,
  res: { status: (code: number) => { json: (body: unknown) => void } },
) => {
  const doc = await CandidateDocumentStorage.getById(documentId);
  if (!doc || doc.candidateId !== candidateId) {
    res.status(404).json({ error: "Document not found for this candidate" });
    return null;
  }
  return doc;
};

router.post("/candidates/:candidateId/documents/:id/analyze", async (req, res) => {
  try {
    const doc = await getScopedDocument(req.params.candidateId, req.params.id, res);
    if (!doc) return;
    const candidate = await CandidateStorage.getById(doc.candidateId);
    const ctx = {
      documentType: doc.documentType,
      fullName: candidate?.fullName ?? undefined,
      dateOfBirth: candidate?.dateOfBirth ?? undefined,
      country: candidate?.nationalIdCountry || candidate?.countryOfResidence || candidate?.nationality || undefined,
      workLocation: candidate?.workLocation ?? undefined,
    };

    let analysis: AiAnalysis | null = null;
    const hasFile = doc.filePath && fs.existsSync(doc.filePath);
    if (hasFile) {
      try {
        const meta = (doc.metadata as any) || {};
        const dataUrl = await toImageDataUrl(doc.filePath!, meta.mimeType);
        analysis = await runOpenAiAnalysis(dataUrl, ctx);
      } catch (e) {
        console.error("Document rasterization failed:", e instanceof Error ? e.message : e);
      }
    }
    if (!analysis) {
      analysis = simulatedAnalysis(doc.documentType, doc.fileName || "document", candidate);
    }

    // Never log extracted ID values in the clear.
    const idField = analysis.extractedFields.find((f) => f.key === "idNumber");
    console.log(
      `[ai-doc] analyzed ${doc.id} (${doc.documentType}) → ${analysis.matchesRequirement ? "validated" : "rejected"} ` +
        `(${analysis.confidence}%, source=${analysis.source}${idField ? `, id=${maskValue(idField.value)}` : ""})`,
    );

    const newStatus = analysis.matchesRequirement ? "Validated" : "Rejected";
    const prevMeta = (doc.metadata as any) || {};
    const updated = await CandidateDocumentStorage.update(doc.id, {
      status: newStatus,
      metadata: { ...prevMeta, ai: analysis },
    });
    res.json(updated);
  } catch (error) {
    console.error("Error analyzing candidate document:", error);
    res.status(500).json({ error: "Failed to analyze document" });
  }
});

/** Manual status override: recruiter Verify / Reject / restore. */
router.patch("/candidates/:candidateId/documents/:id/status", async (req, res) => {
  try {
    const { status, verificationStatus, notes } = req.body || {};
    const allowedStatus = new Set(["Pending", "Uploaded", "Validated", "Rejected"]);
    const allowedVerification = new Set(["unverified", "verified"]);
    const doc = await getScopedDocument(req.params.candidateId, req.params.id, res);
    if (!doc) return;
    const patch: Record<string, unknown> = {};
    if (status !== undefined) {
      if (!allowedStatus.has(status)) {
        res.status(400).json({ error: `Invalid status: ${status}` });
        return;
      }
      patch.status = status;
    }
    if (verificationStatus !== undefined) {
      if (!allowedVerification.has(verificationStatus)) {
        res.status(400).json({ error: `Invalid verificationStatus: ${verificationStatus}` });
        return;
      }
      patch.verificationStatus = verificationStatus;
    }
    if (notes !== undefined) {
      const prevMeta = (doc.metadata as any) || {};
      patch.metadata = { ...prevMeta, reviewNotes: String(notes) };
    }
    const updated = await CandidateDocumentStorage.update(doc.id, patch);
    res.json(updated);
  } catch (error) {
    console.error("Error updating document status:", error);
    res.status(500).json({ error: "Failed to update document status" });
  }
});

/** Apply selected extracted fields to the candidate profile. */
router.post("/candidates/:candidateId/documents/:id/apply-to-profile", async (req, res) => {
  try {
    const doc = await getScopedDocument(req.params.candidateId, req.params.id, res);
    if (!doc) return;
    // Values are never taken from the request body: the caller names which
    // profile fields to apply, and the values come from the AI extraction
    // stored server-side under metadata.ai for THIS document.
    const requested: unknown = (req.body || {}).profileFields;
    if (!Array.isArray(requested) || requested.length === 0) {
      res.status(400).json({ error: "profileFields array is required" });
      return;
    }
    const ai = ((doc.metadata as any) || {}).ai as AiAnalysis | undefined;
    if (!ai || !Array.isArray(ai.extractedFields)) {
      res.status(400).json({ error: "This document has no AI-extracted data to apply" });
      return;
    }
    const patch: Record<string, string> = {};
    for (const key of requested) {
      if (typeof key !== "string" || !PROFILE_FIELD_KEYS.has(key)) {
        res.status(400).json({ error: `Invalid profile field: ${String(key)}` });
        return;
      }
      const extracted = ai.extractedFields.find(
        (f) => f.profileField === key && typeof f.value === "string" && f.value.trim(),
      );
      if (!extracted) {
        res.status(400).json({ error: `No AI-extracted value for profile field: ${key}` });
        return;
      }
      patch[key] = extracted.value.trim();
    }
    const updated = await CandidateStorage.update(doc.candidateId, patch);
    if (!updated) {
      res.status(404).json({ error: "Candidate not found" });
      return;
    }
    console.log(
      `[ai-doc] applied ${Object.keys(patch).join(", ")} to candidate ${doc.candidateId} ` +
        `(values: ${Object.values(patch).map(maskValue).join(", ")})`,
    );
    res.json({ applied: Object.keys(patch), candidate: updated });
  } catch (error) {
    console.error("Error applying extracted fields:", error);
    res.status(500).json({ error: "Failed to apply fields to profile" });
  }
});

/** Download a single document file. */
router.get("/candidates/:candidateId/documents/:id/download", async (req, res) => {
  try {
    const doc = await getScopedDocument(req.params.candidateId, req.params.id, res);
    if (!doc) return;
    if (doc.filePath && fs.existsSync(doc.filePath)) {
      res.download(doc.filePath, doc.fileName || path.basename(doc.filePath));
      return;
    }
    // Seeded/demo docs have no physical file — serve a text placeholder.
    const content = `Document: ${doc.documentType}\nFile: ${doc.fileName}\nStatus: ${doc.status}\n(This is demo seed data without a stored file.)`;
    res.setHeader("Content-Type", "text/plain");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${(doc.fileName || "document.txt").replace(/"/g, "")}"`,
    );
    res.send(content);
  } catch (error) {
    console.error("Error downloading document:", error);
    res.status(500).json({ error: "Failed to download document" });
  }
});

/** Download all of a candidate's uploaded documents as a ZIP. */
router.get("/candidates/:candidateId/documents/download-all", async (req, res) => {
  try {
    const docs = (await CandidateDocumentStorage.getByCandidateId(req.params.candidateId)).filter(
      (d: any) => d.category !== "preonboarding" && d.fileName && d.status !== "Pending",
    );
    if (docs.length === 0) {
      res.status(404).json({ error: "No uploaded documents to download" });
      return;
    }
    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${req.params.candidateId}_documents.zip"`,
    );
    const archive = new ZipArchive({ zlib: { level: 6 } });
    archive.on("error", (err: Error) => {
      console.error("ZIP archive error:", err);
      res.destroy(err);
    });
    archive.pipe(res);
    const used = new Set<string>();
    for (const doc of docs) {
      let name = doc.fileName || `${doc.documentType}.txt`;
      if (used.has(name)) name = `${doc.id}-${name}`;
      used.add(name);
      if (doc.filePath && fs.existsSync(doc.filePath)) {
        archive.file(doc.filePath, { name });
      } else {
        archive.append(
          `Document: ${doc.documentType}\nFile: ${doc.fileName}\nStatus: ${doc.status}\n(Demo seed data without a stored file.)`,
          { name: name.endsWith(".txt") ? name : `${name}.txt` },
        );
      }
    }
    await archive.finalize();
  } catch (error) {
    console.error("Error building documents ZIP:", error);
    if (!res.headersSent) res.status(500).json({ error: "Failed to build ZIP" });
  }
});

export default router;
