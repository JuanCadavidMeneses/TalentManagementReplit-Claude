import { Router, type IRouter } from "express";
import { randomUUID } from "crypto";
import { EmailTemplateStorage } from "../storage.js";
import {
  EMAIL_TEMPLATE_EVENTS,
  EMAIL_TEMPLATE_RECIPIENTS,
  EMAIL_TEMPLATE_STATUSES,
} from "../seed/emailTemplateCatalog.js";

const router: IRouter = Router();

const VALID_EVENTS = EMAIL_TEMPLATE_EVENTS.map((e) => e.key);
const VALID_RECIPIENTS = EMAIL_TEMPLATE_RECIPIENTS.map((r) => r.key);
const VALID_STATUSES = EMAIL_TEMPLATE_STATUSES;

function validateTemplatePayload(body: any, { partial = false } = {}): string | null {
  if (!partial || body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      return "name is required";
    }
  }
  if (!partial || body.event !== undefined) {
    if (typeof body.event !== "string" || !VALID_EVENTS.includes(body.event)) {
      return `event must be one of: ${VALID_EVENTS.join(", ")}`;
    }
  }
  if (!partial || body.recipient !== undefined) {
    if (
      typeof body.recipient !== "string" ||
      !VALID_RECIPIENTS.includes(body.recipient)
    ) {
      return `recipient must be one of: ${VALID_RECIPIENTS.join(", ")}`;
    }
  }
  if (body.status !== undefined && !VALID_STATUSES.includes(body.status)) {
    return `status must be one of: ${VALID_STATUSES.join(", ")}`;
  }
  // geo / workLocation are foundation-object codes, so they are not validated
  // against a fixed list here. "All" is the wildcard that matches every scope.
  if (body.geo !== undefined && typeof body.geo !== "string") {
    return "geo must be a string";
  }
  if (body.workLocation !== undefined && typeof body.workLocation !== "string") {
    return "workLocation must be a string";
  }
  return null;
}

function pickTemplateFields(body: any) {
  const out: Record<string, unknown> = {};
  if (body.name !== undefined) out.name = String(body.name).trim();
  if (body.event !== undefined) out.event = body.event;
  if (body.recipient !== undefined) out.recipient = body.recipient;
  if (body.geo !== undefined) out.geo = String(body.geo).trim() || "All";
  if (body.workLocation !== undefined) {
    out.workLocation = String(body.workLocation).trim() || "All";
  }
  if (body.subject !== undefined) out.subject = String(body.subject ?? "");
  if (body.content !== undefined) out.content = body.content;
  if (body.status !== undefined) out.status = body.status;
  return out;
}

async function assertUniqueActive(
  event: string,
  recipient: string,
  geo: string,
  workLocation: string,
  status: string,
  ignoreId?: string,
) {
  if (status !== "Active") return null;
  const all = await EmailTemplateStorage.getAll();
  const clash = all.find(
    (t) =>
      t.event === event &&
      t.recipient === recipient &&
      (t.geo ?? "All") === geo &&
      (t.workLocation ?? "All") === workLocation &&
      t.status === "Active" &&
      t.id !== ignoreId,
  );
  if (!clash) return null;
  const scope = `GEO "${geo}" / work location "${workLocation}"`;
  return `An active template already exists for event "${event}", recipient "${recipient}" and ${scope}. Deactivate it first.`;
}

router.get("/email-templates", async (_req, res) => {
  try {
    const templates = await EmailTemplateStorage.getAll();
    res.json(templates);
  } catch (err) {
    console.error("GET /email-templates failed:", err);
    res.status(500).json({ error: "Failed to fetch email templates" });
  }
});

router.get("/email-templates/catalog", (_req, res) => {
  res.json({
    events: EMAIL_TEMPLATE_EVENTS,
    recipients: EMAIL_TEMPLATE_RECIPIENTS,
    statuses: EMAIL_TEMPLATE_STATUSES,
  });
});

router.get("/email-templates/:id", async (req, res) => {
  try {
    const template = await EmailTemplateStorage.getById(req.params.id);
    if (!template) {
      res.status(404).json({ error: "Email template not found" });
      return;
    }
    res.json(template);
  } catch (err) {
    console.error("GET /email-templates/:id failed:", err);
    res.status(500).json({ error: "Failed to fetch email template" });
  }
});

router.post("/email-templates", async (req, res) => {
  try {
    const validationError = validateTemplatePayload(req.body);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }
    const uniqueError = await assertUniqueActive(
      req.body.event,
      req.body.recipient,
      req.body.geo ?? "All",
      req.body.workLocation ?? "All",
      req.body.status ?? "Draft",
    );
    if (uniqueError) {
      res.status(409).json({ error: uniqueError });
      return;
    }
    const template = await EmailTemplateStorage.create({
      id: `et-${randomUUID()}`,
      ...pickTemplateFields(req.body),
    });
    res.status(201).json(template);
  } catch (err) {
    console.error("POST /email-templates failed:", err);
    res.status(500).json({ error: "Failed to create email template" });
  }
});

router.put("/email-templates/:id", async (req, res) => {
  try {
    const validationError = validateTemplatePayload(req.body, { partial: true });
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }
    const existing = await EmailTemplateStorage.getById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: "Email template not found" });
      return;
    }
    const nextEvent = req.body.event ?? existing.event;
    const nextRecipient = req.body.recipient ?? existing.recipient;
    const nextGeo = req.body.geo ?? existing.geo ?? "All";
    const nextWorkLocation =
      req.body.workLocation ?? existing.workLocation ?? "All";
    const nextStatus = req.body.status ?? existing.status;
    const uniqueError = await assertUniqueActive(
      nextEvent,
      nextRecipient,
      nextGeo,
      nextWorkLocation,
      nextStatus,
      req.params.id,
    );
    if (uniqueError) {
      res.status(409).json({ error: uniqueError });
      return;
    }
    const updated = await EmailTemplateStorage.update(
      req.params.id,
      pickTemplateFields(req.body),
    );
    if (!updated) {
      res.status(404).json({ error: "Email template not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    console.error("PUT /email-templates/:id failed:", err);
    res.status(500).json({ error: "Failed to update email template" });
  }
});

router.delete("/email-templates/:id", async (req, res) => {
  try {
    const deleted = await EmailTemplateStorage.delete(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: "Email template not found" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    console.error("DELETE /email-templates/:id failed:", err);
    res.status(500).json({ error: "Failed to delete email template" });
  }
});

router.post("/email-templates/:id/duplicate", async (req, res) => {
  try {
    const source = await EmailTemplateStorage.getById(req.params.id);
    if (!source) {
      res.status(404).json({ error: "Email template not found" });
      return;
    }
    const copy = await EmailTemplateStorage.create({
      id: `et-${randomUUID()}`,
      name: `${source.name} (Copy)`,
      event: source.event,
      recipient: source.recipient,
      geo: source.geo ?? "All",
      workLocation: source.workLocation ?? "All",
      subject: source.subject,
      content: source.content,
      status: "Draft",
    });
    res.status(201).json(copy);
  } catch (err) {
    console.error("POST /email-templates/:id/duplicate failed:", err);
    res.status(500).json({ error: "Failed to duplicate email template" });
  }
});

export default router;
