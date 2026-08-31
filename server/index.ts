import express from "express";
import cors from "cors";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import router from "./routes/index.js";
import { applyDbExtras, assertCriticalColumns } from "@workspace/db";
import { recomputeAllRequisitionPostingStates } from "./storage.js";
import { seedRequisitions } from "./seed/seedRequisitions.js";
import { seedAdditionalRequisitions } from "./seed/seedAdditionalRequisitions.js";
import { seedFoundationObjects } from "./seed/seedFoundationObjects.js";
import { seedFoundationObjectsImport } from "./seed/seedFoundationObjectsImport.js";
import { seedCountryFieldSchemas } from "./seed/seedCountryFieldSchemas.js";
import { seedLetterTemplates } from "./seed/seedLetterTemplates.js";
import { seedEmailTemplates } from "./seed/seedEmailTemplates.js";
import { seedSalaryCalculatorConfig } from "./seed/seedSalaryCalculatorConfig.js";
import { seedJobTitlesByCategory } from "./seed/seedJobTitlesByCategory.js";
import { seedReferenceData } from "./seed/seedReferenceData.js";
import { seedWorkLocationsAndCostCenters } from "./seed/seedWorkLocationsAndCostCenters.js";
import { seedCandidates } from "./seed/seedCandidates.js";
import { seedConfidentialCandidates } from "./seed/seedConfidentialCandidates.js";
import { seedCandidateData } from "./seed/seedCandidateData.js";
import { seedCandidateAiDocuments } from "./seed/seedCandidateAiDocuments.js";
import { backfillWorkLocation } from "./seed/backfillWorkLocation.js";
import { backfillRequisitionLocation } from "./seed/backfillRequisitionLocation.js";
import { backfillRequisitionDropdowns } from "./seed/backfillRequisitionDropdowns.js";
import { backfillRequisitionFieldFormats } from "./seed/backfillRequisitionFieldFormats.js";
import { backfillJobPostings } from "./seed/backfillJobPostings.js";
import { backfillCandidateApplicationId } from "./seed/backfillCandidateApplicationId.js";
import { seedJobPostingScenarios } from "./seed/seedJobPostingScenarios.js";
import { seedUnassignedCandidates } from "./seed/seedUnassignedCandidates.js";
import { seedOfferApprovals } from "./seed/seedOfferApprovals.js";
import { seedRoles } from "./seed/seedRoles.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rawPort = process.env["PORT"];
if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}
const port = Number(rawPort);
if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const isProduction = process.env["NODE_ENV"] === "production";

async function main() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(cors());
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", router);

  if (isProduction) {
    const clientDist = path.resolve(__dirname, "public");
    app.use(express.static(clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(clientDist, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      configFile: path.resolve(process.cwd(), "vite.config.ts"),
      server: {
        middlewareMode: true,
        host: "0.0.0.0",
        allowedHosts: true,
        // Share the Express HTTP server for the HMR WebSocket so no separate
        // port is needed. A standalone HMR port conflicts with Replit's proxy,
        // and hmr:false leaves the injected Vite client throwing unhandled
        // "WebSocket closed without opened" rejections (runtime error overlay).
        hmr: { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  try {
    await assertCriticalColumns();
  } catch (err) {
    if (isProduction) {
      console.error(err);
      throw err;
    }
    console.warn("[db] critical-column drift check failed in development:", err);
  }

  httpServer.listen(port, async () => {
    console.log(`Server listening on port ${port}`);
    try {
      await applyDbExtras();
      await seedFoundationObjects();
      await seedReferenceData();
      await seedWorkLocationsAndCostCenters();
      await seedFoundationObjectsImport();
      await seedJobTitlesByCategory();
      await seedCountryFieldSchemas();
      await seedLetterTemplates();
      await seedEmailTemplates();
      await seedSalaryCalculatorConfig();
      await seedRequisitions();
      await seedAdditionalRequisitions();
      await seedCandidates();
      await seedUnassignedCandidates();
      await seedOfferApprovals();
      await seedRoles();
      await seedConfidentialCandidates();
      await seedCandidateData();
      await seedCandidateAiDocuments();
      await backfillCandidateApplicationId();
      await backfillRequisitionDropdowns();
      await backfillRequisitionFieldFormats();
      await backfillJobPostings();
      await seedJobPostingScenarios();
      await backfillWorkLocation();
      await backfillRequisitionLocation();
      try {
        const touched = await recomputeAllRequisitionPostingStates();
        console.log(
          `Recomputed posting_status for ${touched} requisition(s) with job postings.`,
        );
      } catch (err) {
        console.error("recomputeAllRequisitionPostingStates failed:", err);
      }
    } catch (error) {
      console.error("Error running seed:", error);
    }
  });
}

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
