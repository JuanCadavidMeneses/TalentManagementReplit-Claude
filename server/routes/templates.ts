import { Router, type IRouter } from "express";

const router: IRouter = Router();

const defaultTemplates = [
  {
    id: "tpl-verbal-1",
    name: "Standard Verbal Offer - Agent/Hourly",
    type: "Verbal",
    category: "Agent/Hourly",
    isActive: true,
    content: "<p>Dear {{candidateName}},</p><p>We are pleased to extend a verbal offer for the position of {{positionTitle}} at {{client}}.</p>",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tpl-legal-1",
    name: "Standard Legal Offer - Agent/Hourly",
    type: "Legal",
    category: "Agent/Hourly",
    isActive: true,
    content: "<p>Dear {{candidateName}},</p><p>This letter confirms our offer of employment for the position of {{positionTitle}}.</p>",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tpl-verbal-2",
    name: "Standard Verbal Offer - Exempt",
    type: "Verbal",
    category: "Exempt",
    isActive: true,
    content: "<p>Dear {{candidateName}},</p><p>We are pleased to extend a verbal offer for the exempt position of {{positionTitle}}.</p>",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tpl-legal-2",
    name: "Standard Legal Offer - Exempt",
    type: "Legal",
    category: "Exempt",
    isActive: true,
    content: "<p>Dear {{candidateName}},</p><p>This letter confirms our offer of employment for the exempt position of {{positionTitle}}.</p>",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

let templates = [...defaultTemplates];

router.get("/templates", (_req, res) => {
  res.json(templates);
});

router.get("/templates/:id", (req, res) => {
  const template = templates.find(t => t.id === req.params.id);
  if (!template) {
    res.status(404).json({ error: "Template not found" }); return;
  }
  res.json(template);
});

router.post("/templates", (req, res) => {
  const template = {
    id: `tpl-${crypto.randomUUID().slice(0, 8)}`,
    ...req.body,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  templates.push(template);
  res.status(201).json(template);
});

router.put("/templates/:id", (req, res) => {
  const idx = templates.findIndex(t => t.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Template not found" }); return;
  }
  templates[idx] = { ...templates[idx], ...req.body, updatedAt: new Date().toISOString() };
  res.json(templates[idx]);
});

router.delete("/templates/:id", (req, res) => {
  const idx = templates.findIndex(t => t.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Template not found" }); return;
  }
  templates.splice(idx, 1);
  res.json({ success: true });
});

router.post("/templates/:id/toggle", (req, res) => {
  const idx = templates.findIndex(t => t.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: "Template not found" }); return;
  }
  templates[idx] = { ...templates[idx], isActive: !templates[idx].isActive, updatedAt: new Date().toISOString() };
  res.json(templates[idx]);
});

export default router;
