import { db } from "@workspace/db";
import { salaryCalculatorConfig } from "@workspace/db/schema";
import {
  SALARY_CALC_DEFAULTS,
  SALARY_CALC_ENGINES,
  SALARY_CALC_GEOS,
} from "./salaryCalculatorDefaults.js";

const SEED_RESET = process.env.SEED_RESET === "1";

export async function seedSalaryCalculatorConfig() {
  if (SEED_RESET) {
    console.log("[seedSalaryCalculatorConfig] SEED_RESET=1 — wiping salary calculator config");
    await db.delete(salaryCalculatorConfig);
  }

  let inserted = 0;
  for (const geo of SALARY_CALC_GEOS) {
    const result = await db
      .insert(salaryCalculatorConfig)
      .values({
        id: `scc-${geo.toLowerCase()}`,
        geoCode: geo,
        engineType: SALARY_CALC_ENGINES[geo],
        config: SALARY_CALC_DEFAULTS[geo],
        updatedBy: "seed",
      })
      .onConflictDoNothing({ target: salaryCalculatorConfig.geoCode })
      .returning({ id: salaryCalculatorConfig.id });
    inserted += result.length;
  }
  if (inserted > 0) {
    console.log(`[seedSalaryCalculatorConfig] inserted ${inserted} default config(s)`);
  }
}
