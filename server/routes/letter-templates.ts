import { Router, type IRouter } from "express";
import { randomUUID } from "crypto";
import { LetterTemplateStorage } from "../storage.js";

const router: IRouter = Router();

const VALID_STATUSES = ["Active", "Inactive"];
const VALID_LETTER_TYPES = ["Legal Offer", "Verbal Offer"];

function validateTemplatePayload(body: any, { partial = false } = {}): string | null {
  if (!partial || body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      return "name is required";
    }
  }
  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    return `status must be one of: ${VALID_STATUSES.join(", ")}`;
  }
  if (body.letterType !== undefined && !VALID_LETTER_TYPES.includes(body.letterType)) {
    return `letterType must be one of: ${VALID_LETTER_TYPES.join(", ")}`;
  }
  return null;
}

function pickTemplateFields(body: any) {
  const out: Record<string, unknown> = {};
  if (body.name !== undefined) out.name = String(body.name).trim();
  if (body.country !== undefined) out.country = body.country;
  if (body.letterType !== undefined) out.letterType = body.letterType;
  if (body.status !== undefined) out.status = body.status;
  if (body.requiresSignature !== undefined) out.requiresSignature = !!body.requiresSignature;
  if (body.content !== undefined) out.content = body.content;
  return out;
}

router.get("/letter-templates", async (_req, res) => {
  try {
    const templates = await LetterTemplateStorage.getAll();
    res.json(templates);
  } catch (err) {
    console.error("GET /letter-templates failed:", err);
    res.status(500).json({ error: "Failed to fetch letter templates" });
  }
});

router.get("/letter-templates/:id", async (req, res) => {
  try {
    const template = await LetterTemplateStorage.getById(req.params.id);
    if (!template) {
      res.status(404).json({ error: "Letter template not found" });
      return;
    }
    res.json(template);
  } catch (err) {
    console.error("GET /letter-templates/:id failed:", err);
    res.status(500).json({ error: "Failed to fetch letter template" });
  }
});

router.post("/letter-templates", async (req, res) => {
  try {
    const validationError = validateTemplatePayload(req.body);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }
    const template = await LetterTemplateStorage.create({
      id: `lt-${randomUUID()}`,
      ...pickTemplateFields(req.body),
    });
    res.status(201).json(template);
  } catch (err) {
    console.error("POST /letter-templates failed:", err);
    res.status(500).json({ error: "Failed to create letter template" });
  }
});

router.put("/letter-templates/:id", async (req, res) => {
  try {
    const validationError = validateTemplatePayload(req.body, { partial: true });
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }
    const updated = await LetterTemplateStorage.update(
      req.params.id,
      pickTemplateFields(req.body),
    );
    if (!updated) {
      res.status(404).json({ error: "Letter template not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    console.error("PUT /letter-templates/:id failed:", err);
    res.status(500).json({ error: "Failed to update letter template" });
  }
});

router.delete("/letter-templates/:id", async (req, res) => {
  try {
    const deleted = await LetterTemplateStorage.delete(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: "Letter template not found" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    console.error("DELETE /letter-templates/:id failed:", err);
    res.status(500).json({ error: "Failed to delete letter template" });
  }
});

router.post("/letter-templates/:id/duplicate", async (req, res) => {
  try {
    const source = await LetterTemplateStorage.getById(req.params.id);
    if (!source) {
      res.status(404).json({ error: "Letter template not found" });
      return;
    }
    const copy = await LetterTemplateStorage.create({
      id: `lt-${randomUUID()}`,
      name: `${source.name} (Copy)`,
      country: source.country,
      letterType: source.letterType,
      status: source.status,
      requiresSignature: source.requiresSignature,
      content: source.content,
    });
    res.status(201).json(copy);
  } catch (err) {
    console.error("POST /letter-templates/:id/duplicate failed:", err);
    res.status(500).json({ error: "Failed to duplicate letter template" });
  }
});

export default router;
