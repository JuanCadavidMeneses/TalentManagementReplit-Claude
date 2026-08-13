import { db } from "@workspace/db";
import { candidates } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

export const PREHIRE_COMPLETED_STATUS = "PreHire Validation Completed";

const stripDiacritics = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const slugPart = (s: string) =>
  stripDiacritics(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();

/**
 * Generate a unique Domain ID for a candidate in the form
 * `iqor.firstname.lastname`. If a collision exists, append `-N` until unique.
 * Falls back to a random suffix when first/last names are missing.
 */
export async function generateDomainId(candidate: any): Promise<string> {
  const first = slugPart(candidate.firstName || candidate.legalFirstName || "");
  const last = slugPart(candidate.lastName || candidate.legalLastName || "");
  const base = first && last
    ? `iqor.${first}.${last}`
    : `iqor.candidate.${(candidate.id || Date.now().toString(36)).slice(-8).toLowerCase()}`;

  let candidateId = base;
  let suffix = 1;
  // Loop until we find an unused domain id (excluding this candidate row).
  // Cap iterations to avoid infinite loops in pathological cases.
  for (let i = 0; i < 1000; i++) {
    const existing = await db
      .select({ id: candidates.id })
      .from(candidates)
      .where(eq(candidates.domainId, candidateId));
    const taken = existing.find((r) => r.id !== candidate.id);
    if (!taken) return candidateId;
    suffix += 1;
    candidateId = `${base}-${suffix}`;
  }
  // Last-resort fallback
  return `${base}-${Date.now().toString(36)}`;
}
