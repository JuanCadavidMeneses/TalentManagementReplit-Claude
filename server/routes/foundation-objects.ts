import { Router, type IRouter } from "express";
import { FoundationObjectStorage } from "../storage.js";

const router: IRouter = Router();

router.get("/foundation-objects", async (req, res) => {
  try {
    const type = (req.query["type"] ?? req.query["objectType"]) as
      | string
      | undefined;
    const parentCode = req.query["parentCode"] as string | undefined;

    let rows;
    if (type && parentCode) {
      rows = await FoundationObjectStorage.getByTypeAndParent(type, parentCode);
    } else if (type) {
      rows = await FoundationObjectStorage.getByType(type);
    } else if (parentCode) {
      rows = await FoundationObjectStorage.getByParent(parentCode);
    } else {
      rows = await FoundationObjectStorage.getAll();
    }

    res.json(rows);
  } catch (error) {
    console.error("Error fetching foundation objects:", error);
    res.status(500).json({ error: "Failed to fetch foundation objects" });
  }
});

export default router;
