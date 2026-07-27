import { Router, type IRouter } from "express";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../storage.js";
import { foundationObjects } from "@workspace/db/schema";

const router: IRouter = Router();

type FieldDef = { picklistCode?: string; [k: string]: unknown };
type Section = { title: string; fields: FieldDef[] } | null;
type SchemaMeta = {
  country: string;
  sections: {
    additionalInfo: Section;
    address: Section;
    nationalIds: Section;
    contact: Section;
  };
  nationalIdTypes: Array<Record<string, unknown>>;
  payComponentCodes: string[];
};

function collectPicklistCodes(meta: SchemaMeta): string[] {
  const codes = new Set<string>();
  for (const section of Object.values(meta.sections)) {
    if (!section) continue;
    for (const f of section.fields) {
      if (f.picklistCode && typeof f.picklistCode === "string") {
        codes.add(f.picklistCode);
      }
    }
  }
  return Array.from(codes);
}

async function loadPicklists(codes: string[]) {
  if (codes.length === 0) return {};
  const rows = await db
    .select({
      objectType: foundationObjects.objectType,
      code: foundationObjects.code,
      name: foundationObjects.name,
      metadata: foundationObjects.metadata,
    })
    .from(foundationObjects)
    .where(inArray(foundationObjects.objectType, codes));
  const out: Record<string, Array<{ code: string; name: string; metadata: unknown }>> = {};
  for (const r of rows) {
    if (!out[r.objectType]) out[r.objectType] = [];
    out[r.objectType].push({ code: r.code, name: r.name, metadata: r.metadata });
  }
  for (const c of codes) {
    if (out[c]) {
      out[c].sort((a, b) => {
        const ao = (a.metadata as { sortOrder?: number } | null)?.sortOrder ?? 0;
        const bo = (b.metadata as { sortOrder?: number } | null)?.sortOrder ?? 0;
        if (ao !== bo) return ao - bo;
        return a.name.localeCompare(b.name);
      });
    }
  }
  return out;
}

async function loadPayComponents(country: string) {
  const rows = await db
    .select({
      code: foundationObjects.code,
      name: foundationObjects.name,
      metadata: foundationObjects.metadata,
    })
    .from(foundationObjects)
    .where(
      and(
        eq(foundationObjects.objectType, "pay_component_catalog"),
        eq(foundationObjects.parentCode, country),
      ),
    );
  const items = rows.map((r) => {
    const md = (r.metadata ?? {}) as Record<string, unknown>;
    return {
      code: (md["payComponentCode"] as string) ?? r.code,
      name: r.name,
      ...md,
    } as Record<string, unknown> & { code: string; name: string };
  });
  items.sort((a, b) => {
    const ai = typeof a["payComponentId"] === "number" ? (a["payComponentId"] as number) : Number.MAX_SAFE_INTEGER;
    const bi = typeof b["payComponentId"] === "number" ? (b["payComponentId"] as number) : Number.MAX_SAFE_INTEGER;
    if (ai !== bi) return ai - bi;
    return a.code.localeCompare(b.code);
  });
  return items;
}

async function loadCountrySchema(country: string) {
  const rows = await db
    .select()
    .from(foundationObjects)
    .where(
      and(
        eq(foundationObjects.objectType, "candidate_field_schema"),
        eq(foundationObjects.code, country),
      ),
    );
  if (rows.length === 0) return null;
  const meta = rows[0].metadata as SchemaMeta;
  const [picklists, payComponents] = await Promise.all([
    loadPicklists(collectPicklistCodes(meta)),
    loadPayComponents(country),
  ]);
  return {
    country,
    sections: meta.sections,
    nationalIdTypes: meta.nationalIdTypes,
    picklists,
    payComponents,
  };
}

router.get("/candidate-field-schema", async (req, res) => {
  try {
    const country = (req.query["country"] as string | undefined)?.toUpperCase();
    if (country) {
      const result = await loadCountrySchema(country);
      if (!result) {
        res.status(404).json({ error: `No schema for country ${country}` });
        return;
      }
      res.json(result);
      return;
    }
    const rows = await db
      .select({ code: foundationObjects.code })
      .from(foundationObjects)
      .where(eq(foundationObjects.objectType, "candidate_field_schema"));
    const countries = rows.map((r) => r.code).sort();
    const results = await Promise.all(countries.map((c) => loadCountrySchema(c)));
    const map: Record<string, unknown> = {};
    countries.forEach((c, i) => {
      map[c] = results[i];
    });
    res.json(map);
  } catch (error) {
    console.error("Error fetching candidate field schema:", error);
    res.status(500).json({ error: "Failed to fetch candidate field schema" });
  }
});

export default router;
