import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import requisitionsRouter from "./requisitions.js";
import candidatesRouter from "./candidates.js";
import seedDataRouter from "./seed-data.js";
import foundationObjectsRouter from "./foundation-objects.js";
import templatesRouter from "./templates.js";
import confidentialCandidatesRouter from "./confidential-candidates.js";
import aiJobPostingRouter from "./ai-job-posting.js";
import aiParseRequisitionRouter from "./ai-parse-requisition.js";
import jobPostingsRouter from "./job-postings.js";
import candidateFieldSchemaRouter from "./candidate-field-schema.js";
import letterTemplatesRouter from "./letter-templates.js";
import salaryConfigRouter from "./salary-config.js";
import offerApprovalsRouter from "./offer-approvals.js";
import rolesRouter from "./roles.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(requisitionsRouter);
router.use(candidatesRouter);
router.use(seedDataRouter);
router.use(foundationObjectsRouter);
router.use(templatesRouter);
router.use(confidentialCandidatesRouter);
router.use(aiJobPostingRouter);
router.use(aiParseRequisitionRouter);
router.use(jobPostingsRouter);
router.use(candidateFieldSchemaRouter);
router.use(letterTemplatesRouter);
router.use(salaryConfigRouter);
router.use(offerApprovalsRouter);
router.use(rolesRouter);

export default router;
