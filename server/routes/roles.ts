import { Router } from "express";
import { RoleStorage } from "../storage.js";
import { randomUUID } from "crypto";

const router = Router();

router.get("/roles", async (_req, res) => {
  try {
    const roles = await RoleStorage.getAll();
    res.json(roles);
  } catch (e) {
    console.error("GET /roles error", e);
    res.status(500).json({ error: "Failed to fetch roles" });
  }
});

router.get("/roles/:id", async (req, res) => {
  try {
    const role = await RoleStorage.getById(req.params.id);
    if (!role) return res.status(404).json({ error: "Role not found" });
    res.json(role);
  } catch (e) {
    console.error("GET /roles/:id error", e);
    res.status(500).json({ error: "Failed to fetch role" });
  }
});

router.post("/roles", async (req, res) => {
  try {
    const { name, effectiveDate, endDate, createdBy } = req.body;
    if (!name || !effectiveDate || !createdBy) {
      return res.status(400).json({ error: "name, effectiveDate, and createdBy are required" });
    }
    const role = await RoleStorage.create({
      id: randomUUID(),
      name,
      effectiveDate,
      endDate: endDate || null,
      createdBy,
    });
    res.status(201).json(role);
  } catch (e) {
    console.error("POST /roles error", e);
    res.status(500).json({ error: "Failed to create role" });
  }
});

router.patch("/roles/:id", async (req, res) => {
  try {
    const { name, effectiveDate, endDate } = req.body;
    const updated = await RoleStorage.update(req.params.id, { name, effectiveDate, endDate: endDate ?? null });
    if (!updated) return res.status(404).json({ error: "Role not found" });
    res.json(updated);
  } catch (e) {
    console.error("PATCH /roles/:id error", e);
    res.status(500).json({ error: "Failed to update role" });
  }
});

router.delete("/roles/:id", async (req, res) => {
  try {
    await RoleStorage.delete(req.params.id);
    res.status(204).end();
  } catch (e) {
    console.error("DELETE /roles/:id error", e);
    res.status(500).json({ error: "Failed to delete role" });
  }
});

router.get("/roles/:id/users", async (req, res) => {
  try {
    const users = await RoleStorage.getUsersByRoleId(req.params.id);
    res.json(users);
  } catch (e) {
    console.error("GET /roles/:id/users error", e);
    res.status(500).json({ error: "Failed to fetch role users" });
  }
});

router.post("/roles/:id/users", async (req, res) => {
  try {
    const { users } = req.body as { users: { domainId: string; jobTitle?: string; workLocation?: string }[] };
    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ error: "users array is required" });
    }
    const records = users.map((u) => ({
      id: randomUUID(),
      roleId: req.params.id,
      domainId: u.domainId,
      jobTitle: u.jobTitle,
      workLocation: u.workLocation,
    }));
    const added = await RoleStorage.addUsers(records);
    res.status(201).json(added);
  } catch (e) {
    console.error("POST /roles/:id/users error", e);
    res.status(500).json({ error: "Failed to add users to role" });
  }
});

router.delete("/roles/:id/users", async (req, res) => {
  try {
    const { userIds } = req.body as { userIds: string[] };
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: "userIds array is required" });
    }
    await RoleStorage.removeUsers(req.params.id, userIds);
    res.status(204).end();
  } catch (e) {
    console.error("DELETE /roles/:id/users error", e);
    res.status(500).json({ error: "Failed to remove users from role" });
  }
});

export default router;
