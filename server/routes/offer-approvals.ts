import { Router, type IRouter } from "express";
import { OfferApprovalStorage } from "../storage.js";

const router: IRouter = Router();

interface ChainStep {
  order: number;
  fullName: string;
  state: "approved" | "current" | "pending" | "rejected" | "sentback" | "delegated";
  receivedDate?: string;
  actionDate?: string;
  comment?: string;
}

function todayStr(): string {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}/${d.getFullYear()}`;
}

router.get("/offer-approvals", async (_req, res) => {
  try {
    const rows = await OfferApprovalStorage.getAll();
    res.json(rows);
  } catch (err) {
    console.error("GET /offer-approvals failed:", err);
    res.status(500).json({ error: "Failed to fetch offer approvals" });
  }
});

router.get("/offer-approvals/:id", async (req, res) => {
  try {
    const row = await OfferApprovalStorage.getById(req.params.id);
    if (!row) {
      res.status(404).json({ error: "Offer approval not found" });
      return;
    }
    res.json(row);
  } catch (err) {
    console.error("GET /offer-approvals/:id failed:", err);
    res.status(500).json({ error: "Failed to fetch offer approval" });
  }
});

router.post("/offer-approvals/:id/approve", async (req, res) => {
  try {
    const row = await OfferApprovalStorage.getById(req.params.id);
    if (!row) {
      res.status(404).json({ error: "Offer approval not found" });
      return;
    }
    if (row.approvalStatus !== "Pending" && row.approvalStatus !== "Rejected") {
      res.status(400).json({ error: "Request is not pending" });
      return;
    }
    const chain = (row.chain as ChainStep[]).map((s) => ({ ...s }));
    let idx = chain.findIndex((s) => s.state === "current" || s.state === "sentback");
    if (idx === -1 && row.approvalStatus === "Rejected") {
      idx = chain.findIndex((s) => s.state === "rejected");
    }
    if (idx === -1) {
      res.status(400).json({ error: "No actionable step in the approval chain" });
      return;
    }
    const comment = typeof req.body?.comment === "string" ? req.body.comment.slice(0, 288) : undefined;
    chain[idx] = { ...chain[idx], state: "approved", actionDate: todayStr(), ...(comment ? { comment } : {}) };
    const nextIdx = chain.findIndex((s, i) => i > idx && (s.state === "pending" || s.state === "delegated"));
    let approvalStatus = row.approvalStatus;
    if (nextIdx === -1) {
      approvalStatus = "Approved";
    } else {
      approvalStatus = "Pending";
      chain[nextIdx] = { ...chain[nextIdx], state: "current", receivedDate: todayStr() };
    }
    const updated = await OfferApprovalStorage.update(row.id, { chain, approvalStatus });
    res.json(updated);
  } catch (err) {
    console.error("POST /offer-approvals/:id/approve failed:", err);
    res.status(500).json({ error: "Failed to approve offer" });
  }
});

router.post("/offer-approvals/:id/deny", async (req, res) => {
  try {
    const row = await OfferApprovalStorage.getById(req.params.id);
    if (!row) {
      res.status(404).json({ error: "Offer approval not found" });
      return;
    }
    if (row.approvalStatus !== "Pending" && row.approvalStatus !== "Rejected") {
      res.status(400).json({ error: "Request is not pending" });
      return;
    }
    const comment = typeof req.body?.comment === "string" ? req.body.comment.trim() : "";
    if (!comment) {
      res.status(400).json({ error: "A reason is required to deny an offer" });
      return;
    }
    const chain = (row.chain as ChainStep[]).map((s) => ({ ...s }));
    let idx = chain.findIndex((s) => s.state === "current" || s.state === "sentback");
    if (idx === -1 && row.approvalStatus === "Rejected") {
      idx = chain.findIndex((s) => s.state === "rejected");
    }
    if (idx === -1) {
      res.status(400).json({ error: "No actionable step in the approval chain" });
      return;
    }
    chain[idx] = { ...chain[idx], state: "rejected", actionDate: todayStr(), comment: comment.slice(0, 288) };
    const updated = await OfferApprovalStorage.update(row.id, { chain, approvalStatus: "Rejected" });
    res.json(updated);
  } catch (err) {
    console.error("POST /offer-approvals/:id/deny failed:", err);
    res.status(500).json({ error: "Failed to deny offer" });
  }
});

router.post("/offer-approvals/:id/delegate", async (req, res) => {
  try {
    const row = await OfferApprovalStorage.getById(req.params.id);
    if (!row) {
      res.status(404).json({ error: "Offer approval not found" });
      return;
    }
    if (row.approvalStatus !== "Pending" && row.approvalStatus !== "Rejected") {
      res.status(400).json({ error: "Request is not pending" });
      return;
    }
    const newApprover = typeof req.body?.newApprover === "string" ? req.body.newApprover.trim() : "";
    const stepOrder = Number(req.body?.stepOrder);
    if (!newApprover) {
      res.status(400).json({ error: "newApprover is required" });
      return;
    }
    const chain = (row.chain as ChainStep[]).map((s) => ({ ...s }));
    let idx = Number.isFinite(stepOrder)
      ? chain.findIndex((s) => s.order === stepOrder)
      : chain.findIndex((s) => s.state === "current" || s.state === "sentback");
    if (idx === -1 && row.approvalStatus === "Rejected") {
      idx = chain.findIndex((s) => s.state === "rejected");
    }
    if (idx === -1) {
      res.status(400).json({ error: "Approval step not found" });
      return;
    }
    const reopeningRejected = row.approvalStatus === "Rejected" && chain[idx].state === "rejected";
    if (!reopeningRejected && chain[idx].state !== "current" && chain[idx].state !== "pending" && chain[idx].state !== "sentback") {
      res.status(400).json({ error: "This step can no longer be delegated" });
      return;
    }
    const alreadyInChain = chain.some((s) => s.fullName.toLowerCase() === newApprover.toLowerCase());
    if (alreadyInChain) {
      res.status(400).json({ error: "The selected approver is already in the approval chain" });
      return;
    }
    if (row.createdBy && row.createdBy.toLowerCase() === newApprover.toLowerCase()) {
      res.status(400).json({ error: "The request creator cannot be an approver" });
      return;
    }
    const comment = typeof req.body?.comment === "string" ? req.body.comment.slice(0, 288) : undefined;
    const wasActionable = chain[idx].state === "current" || chain[idx].state === "sentback" || reopeningRejected;
    chain[idx] = {
      ...chain[idx],
      fullName: newApprover,
      state: wasActionable ? "current" : "pending",
      receivedDate: wasActionable ? todayStr() : chain[idx].receivedDate,
      actionDate: undefined,
      ...(comment ? { comment } : {}),
    };
    const updated = await OfferApprovalStorage.update(row.id, {
      chain,
      ...(reopeningRejected ? { approvalStatus: "Pending" } : {}),
    });
    res.json(updated);
  } catch (err) {
    console.error("POST /offer-approvals/:id/delegate failed:", err);
    res.status(500).json({ error: "Failed to change approver" });
  }
});

export default router;
