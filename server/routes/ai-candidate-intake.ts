import { Router, type IRouter } from "express";
import multer from "multer";
import OpenAI from "openai";

/**
 * AI candidate-intake endpoints.
 *
 * POST /api/ai/parse-cv        — multipart field `cv` (PDF/TXT/DOC/DOCX/PNG/JPEG).
 * POST /api/ai/parse-linkedin  — JSON { profileText?: string, url?: string }.
 *
 * Both return: { fields: { firstName, lastName, email, phone, positionApplied,
 * location, yearsOfExperience }, summary, source: "openai" }.
 *
 * These power the AI Assistant card at the top of every Add Candidate flow.
 * They require OPENAI_API_KEY — when it is missing we return 503 rather than
 * fabricating data.
 */

const router: IRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

let openaiClient: OpenAI | null = null;
const getOpenAI = (): OpenAI | null => {
  if (openaiClient) return openaiClient;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  openaiClient = new OpenAI({ apiKey: key });
  return openaiClient;
};

const OPENAI_MODEL = process.env.OPENAI_VISION_MODEL || "gpt-4o-mini";

const CV_JSON_SCHEMA = {
  name: "cv_extraction",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      firstName: { type: "string", description: "Candidate first (given) name, empty string if unknown" },
      lastName: { type: "string", description: "Candidate last (family) name, empty string if unknown" },
      email: { type: "string", description: "Primary email address, empty string if unknown" },
      phone: { type: "string", description: "Primary phone number, empty string if unknown" },
      positionApplied: { type: "string", description: "Current or most recent job title / role the candidate is best suited for, empty string if unknown" },
      location: { type: "string", description: "City/country the candidate is based in, empty string if unknown" },
      yearsOfExperience: { type: "string", description: "Approximate total years of professional experience as a number string, empty string if unknown" },
      summary: { type: "string", description: "2-3 sentence recruiter-facing summary of the candidate's background, key skills, and seniority." },
    },
    required: [
      "firstName",
      "lastName",
      "email",
      "phone",
      "positionApplied",
      "location",
      "yearsOfExperience",
      "summary",
    ],
  },
} as const;

type CvFields = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  positionApplied: string;
  location: string;
  yearsOfExperience: string;
  summary: string;
};

const SYSTEM_PROMPT =
  "You are an ATS assistant helping a recruiter pre-fill a candidate form. " +
  "Extract only information that is actually present in the provided resume/profile content. " +
  "Never invent emails, phone numbers, or names. Use empty strings for anything not present.";

async function extractWithOpenAI(
  userContent: OpenAI.Chat.Completions.ChatCompletionContentPart[],
): Promise<CvFields> {
  const client = getOpenAI();
  if (!client) {
    const err = new Error("OPENAI_API_KEY is not configured");
    (err as any).status = 503;
    throw err;
  }
  const completion = await client.chat.completions.create({
    model: OPENAI_MODEL,
    temperature: 0,
    response_format: { type: "json_schema", json_schema: CV_JSON_SCHEMA as any },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userContent },
    ],
  });
  const raw = completion.choices[0]?.message?.content || "{}";
  return JSON.parse(raw) as CvFields;
}

/** Convert an uploaded file into OpenAI chat content parts. */
async function fileToContentParts(
  buf: Buffer,
  originalName: string,
  mimetype: string,
): Promise<OpenAI.Chat.Completions.ChatCompletionContentPart[]> {
  const lower = originalName.toLowerCase();
  const isPdf =
    mimetype === "application/pdf" || lower.endsWith(".pdf") || buf.subarray(0, 4).toString() === "%PDF";
  const isImage = mimetype.startsWith("image/");
  const isTxt = mimetype === "text/plain" || lower.endsWith(".txt");
  const isDocx =
    lower.endsWith(".docx") ||
    mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const isDoc = lower.endsWith(".doc") || mimetype === "application/msword";

  if (isImage) {
    return [
      { type: "text", text: "Extract the candidate details from this resume image." },
      { type: "image_url", image_url: { url: `data:${mimetype};base64,${buf.toString("base64")}`, detail: "high" } },
    ];
  }
  if (isPdf) {
    // Render up to the first 3 pages to images so the vision model can read them.
    const { pdf } = await import("pdf-to-img");
    const doc = await pdf(buf, { scale: 2 });
    const parts: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [
      { type: "text", text: "Extract the candidate details from this resume (rendered PDF pages follow)." },
    ];
    let pages = 0;
    for await (const page of doc) {
      parts.push({
        type: "image_url",
        image_url: { url: `data:image/png;base64,${Buffer.from(page).toString("base64")}`, detail: "high" },
      });
      pages += 1;
      if (pages >= 3) break;
    }
    if (pages === 0) throw new Error("Could not render any pages from the PDF");
    return parts;
  }
  if (isTxt) {
    const text = buf.toString("utf8").slice(0, 40_000);
    if (!text.trim()) throw new Error("The text file is empty");
    return [{ type: "text", text: `Extract the candidate details from this resume text:\n\n${text}` }];
  }
  if (isDocx) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer: buf });
    const text = (value || "").slice(0, 40_000);
    if (!text.trim()) throw new Error("Could not extract any text from the DOCX file");
    return [{ type: "text", text: `Extract the candidate details from this resume text:\n\n${text}` }];
  }
  if (isDoc) {
    // Legacy .doc — best-effort: strip binary noise and look for readable text.
    const text = buf
      .toString("latin1")
      .replace(/[^\x20-\x7E\n\r\t]+/g, " ")
      .replace(/\s{3,}/g, "\n")
      .slice(0, 40_000);
    if (text.replace(/\s/g, "").length < 100) {
      throw new Error("Could not read this legacy .doc file — please upload a PDF or DOCX version");
    }
    return [{ type: "text", text: `Extract the candidate details from this resume text (extracted from a legacy .doc file, may contain noise):\n\n${text}` }];
  }
  throw new Error("Unsupported file type. Upload a PDF, DOCX, TXT, or image file.");
}

router.post("/ai/parse-cv", upload.single("cv"), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded. Send the resume as multipart field 'cv'." });
      return;
    }
    if (!getOpenAI()) {
      res.status(503).json({ error: "AI is not configured (missing OPENAI_API_KEY)." });
      return;
    }
    const parts = await fileToContentParts(req.file.buffer, req.file.originalname || "resume", req.file.mimetype || "");
    const { summary, ...fields } = await extractWithOpenAI(parts);
    res.json({ fields, summary, source: "openai" });
  } catch (error: any) {
    const status = error?.status === 503 ? 503 : 422;
    console.error("[parse-cv] failed:", error?.message || error);
    res.status(status).json({ error: error?.message || "Failed to analyze the CV" });
  }
});

router.post("/ai/parse-linkedin", async (req, res) => {
  try {
    const profileText: string = (req.body?.profileText || "").toString().trim();
    const url: string = (req.body?.url || "").toString().trim();
    if (!profileText && !url) {
      res.status(400).json({ error: "Provide 'profileText' (copied LinkedIn profile content) or 'url'." });
      return;
    }
    if (!getOpenAI()) {
      res.status(503).json({ error: "AI is not configured (missing OPENAI_API_KEY)." });
      return;
    }

    let content = profileText;
    if (!content && url) {
      // SSRF guard: only fetch LinkedIn-owned hosts over HTTPS, never follow
      // redirects. Anything else gets the paste-the-text guidance instead.
      let parsed: URL | null = null;
      try {
        parsed = new URL(url);
      } catch {
        parsed = null;
      }
      const host = parsed?.hostname.toLowerCase() ?? "";
      const isLinkedInHost = host === "linkedin.com" || host.endsWith(".linkedin.com");
      if (!parsed || parsed.protocol !== "https:" || !isLinkedInHost) {
        res.status(422).json({
          error:
            "Only https://www.linkedin.com profile URLs are supported. Open the LinkedIn profile, copy its content, and paste it into the profile text box instead.",
        });
        return;
      }
      // LinkedIn serves an auth wall to anonymous requests; try anyway, and fail
      // with a clear message telling the recruiter to paste the profile text.
      try {
        const resp = await fetch(parsed.toString(), {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; ATS-Intake/1.0)" },
          signal: AbortSignal.timeout(8000),
          redirect: "error",
        });
        const html = await resp.text();
        const text = html
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        if (!resp.ok || text.length < 300 || /sign in|join linkedin|authwall/i.test(text.slice(0, 2000))) {
          res.status(422).json({
            error:
              "LinkedIn blocks automated access to profiles. Open the profile, copy its content, and paste it into the profile text box instead.",
          });
          return;
        }
        content = text.slice(0, 40_000);
      } catch {
        res.status(422).json({
          error:
            "Could not fetch that URL. Open the LinkedIn profile, copy its content, and paste it into the profile text box instead.",
        });
        return;
      }
    }

    const { summary, ...fields } = await extractWithOpenAI([
      { type: "text", text: `Extract the candidate details from this LinkedIn profile content:\n\n${content.slice(0, 40_000)}` },
    ]);
    res.json({ fields, summary, source: "openai" });
  } catch (error: any) {
    const status = error?.status === 503 ? 503 : 422;
    console.error("[parse-linkedin] failed:", error?.message || error);
    res.status(status).json({ error: error?.message || "Failed to analyze the LinkedIn profile" });
  }
});

export default router;
