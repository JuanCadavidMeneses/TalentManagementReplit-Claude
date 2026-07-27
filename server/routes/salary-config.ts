import { Router, type IRouter } from "express";
import { z } from "zod";
import { db } from "@workspace/db";
import { salaryCalculatorConfig } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  SALARY_CALC_DEFAULTS,
  SALARY_CALC_ENGINES,
  SALARY_CALC_GEOS,
  type SalaryCalcGeo,
} from "../seed/salaryCalculatorDefaults.js";

const router: IRouter = Router();

const percent = z
  .number()
  .min(0)
  .max(100)
  .refine((n) => Number.isInteger(Math.round(n * 100)) && Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, {
    message: "up to 2 decimals",
  });
const nonNegative = z.number().min(0).finite();
const positiveInt = z.number().int().positive();

const phlConfigSchema = z
  .object({
    marketSegments: z
      .array(
        z
          .object({
            id: z.string().min(1),
            name: z.string().min(1),
            description: z.string(),
            defaultIncreasePct: percent,
            salaryInputActivated: z.boolean(),
          })
          .strict(),
      )
      .min(1),
    timeMultipliers: z
      .object({
        hoursPerDay: positiveInt,
        daysPerMonth: positiveInt,
        daysPerYear: positiveInt,
      })
      .strict(),
    allowances: z.array(
      z
        .object({
          id: z.string().min(1),
          name: z.string().min(1),
          amount: nonNegative,
          currency: z.enum(["PHP", "USD"]),
          frequency: z.enum(["Monthly", "One-time"]),
        })
        .strict(),
    ),
  })
  .strict();

const indConfigSchema = z
  .object({
    hoursSalaryStructure: z
      .object({
        workingHoursPerMonth: positiveInt,
        basicPctOfMonthlyBase: percent,
        adhocPctOfBasic: percent,
        hraPctOfBasic: percent,
      })
      .strict(),
    providentFund: z
      .object({
        pfContributionRatePct: percent,
        pfThreshold: nonNegative,
      })
      .strict(),
    esic: z
      .object({
        grossThreshold: nonNegative,
        employeeRatePct: percent,
        employerRatePct: percent,
      })
      .strict(),
    gratuityBonus: z
      .object({
        gratuityRatePct: percent,
        statutoryBonusRatePct: percent,
        bonusCapBasic: nonNegative,
      })
      .strict(),
    insurance: z
      .object({
        accidentalInsuranceMonthly: nonNegative,
        termInsuranceMonthly: nonNegative,
      })
      .strict(),
  })
  .strict();

const CONFIG_SCHEMAS: Record<SalaryCalcGeo, z.ZodTypeAny> = {
  PHL: phlConfigSchema,
  IND: indConfigSchema,
};

function parseGeo(raw: string): SalaryCalcGeo | null {
  const geo = String(raw || "").toUpperCase();
  return (SALARY_CALC_GEOS as readonly string[]).includes(geo) ? (geo as SalaryCalcGeo) : null;
}

router.get("/admin/salary-config/:geo/defaults", (req, res) => {
  const geo = parseGeo(req.params.geo);
  if (!geo) {
    res.status(400).json({ error: `geo must be one of: ${SALARY_CALC_GEOS.join(", ")}` });
    return;
  }
  res.json({
    geoCode: geo,
    engineType: SALARY_CALC_ENGINES[geo],
    config: SALARY_CALC_DEFAULTS[geo],
  });
});

router.get("/admin/salary-config/:geo", async (req, res) => {
  const geo = parseGeo(req.params.geo);
  if (!geo) {
    res.status(400).json({ error: `geo must be one of: ${SALARY_CALC_GEOS.join(", ")}` });
    return;
  }
  try {
    const [row] = await db
      .select()
      .from(salaryCalculatorConfig)
      .where(eq(salaryCalculatorConfig.geoCode, geo));
    if (!row) {
      res.status(404).json({ error: `No salary calculator config for ${geo}` });
      return;
    }
    res.json(row);
  } catch (err) {
    console.error("GET /admin/salary-config/:geo failed:", err);
    res.status(500).json({ error: "Failed to fetch salary calculator config" });
  }
});

router.put("/admin/salary-config/:geo", async (req, res) => {
  const geo = parseGeo(req.params.geo);
  if (!geo) {
    res.status(400).json({ error: `geo must be one of: ${SALARY_CALC_GEOS.join(", ")}` });
    return;
  }
  const { config: rawConfig } = req.body ?? {};
  if (!rawConfig || typeof rawConfig !== "object" || Array.isArray(rawConfig)) {
    res.status(400).json({ error: "config must be an object" });
    return;
  }
  const parsed = CONFIG_SCHEMAS[geo].safeParse(rawConfig);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join(".") || "config"}: ${i.message}`)
      .join("; ");
    res.status(400).json({ error: `Invalid config for ${geo} — ${detail}` });
    return;
  }
  const config = parsed.data;
  try {
    const [updated] = await db
      .update(salaryCalculatorConfig)
      .set({
        config,
        engineType: SALARY_CALC_ENGINES[geo],
        updatedBy: typeof req.body.updatedBy === "string" ? req.body.updatedBy : "admin",
        updatedAt: new Date(),
      })
      .where(eq(salaryCalculatorConfig.geoCode, geo))
      .returning();
    if (!updated) {
      res.status(404).json({ error: `No salary calculator config for ${geo}` });
      return;
    }
    res.json(updated);
  } catch (err) {
    console.error("PUT /admin/salary-config/:geo failed:", err);
    res.status(500).json({ error: "Failed to update salary calculator config" });
  }
});

export default router;
