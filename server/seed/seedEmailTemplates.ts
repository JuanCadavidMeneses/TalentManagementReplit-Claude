import { db } from "@workspace/db";
import { emailTemplates } from "@workspace/db/schema";
import { EmailTemplateStorage } from "../storage.js";
import { randomUUID } from "crypto";
import {
  EMAIL_TEMPLATE_EVENTS,
} from "./emailTemplateCatalog.js";

const SEED_RESET = process.env.SEED_RESET === "1";

// Minimal HTML skeleton per recipient. Recruiters can rewrite content in the editor;
// this seed only guarantees each (event, recipient) pair exists as a Draft.
function draftBody(eventLabel: string, recipientLabel: string) {
  return `<p>Hello {{CANDIDATE_NAME}},</p><p>This is a placeholder notification for the event <b>${eventLabel}</b>.</p><p>Recipient: ${recipientLabel}.</p><p>Regards,<br/>{{RECRUITER_NAME}}<br/>{{JOB_REQUISITION_LEGAL_ENTITY}}</p>`;
}

function draftSubject(eventLabel: string) {
  return `${eventLabel} - {{JOB_OFFER_JOB_TITLE}}`;
}

export async function seedEmailTemplates() {
  console.log("Seeding email templates (idempotent)...");

  if (SEED_RESET) {
    await db.delete(emailTemplates);
  }

  const existing = await EmailTemplateStorage.getAll();
  // The seed only produces the global (All GEOs / All work locations) baseline,
  // so the key stays scoped to that pair. GEO-specific variants are authored
  // by the admin and are never overwritten here.
  const seen = new Set(
    existing
      .filter((t) => (t.geo ?? "All") === "All" && (t.workLocation ?? "All") === "All")
      .map((t) => `${t.event}::${t.recipient}`),
  );

  let inserted = 0;
  let skipped = 0;

  for (const event of EMAIL_TEMPLATE_EVENTS) {
    for (const recipient of event.defaultRecipients) {
      const key = `${event.key}::${recipient}`;
      if (seen.has(key)) {
        skipped++;
        continue;
      }
      await EmailTemplateStorage.create({
        id: `et-${randomUUID()}`,
        name: `${event.label} - ${recipient}`,
        event: event.key,
        recipient,
        geo: "All",
        workLocation: "All",
        subject: draftSubject(event.label),
        content: draftBody(event.label, recipient),
        status: "Draft",
      });
      inserted++;
      seen.add(key);
    }
  }

  console.log(
    `Email templates seed complete: inserted=${inserted}, existing/skipped=${skipped}, total events=${EMAIL_TEMPLATE_EVENTS.length}`,
  );
}
