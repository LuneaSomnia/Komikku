import { Router, type IRouter } from "express";
import fs from "fs";
import path from "path";
import { lookup } from "mime-types";

const router: IRouter = Router();

router.get("/images", async (req, res): Promise<void> => {
  const filePath = req.query["path"];
  if (!filePath || typeof filePath !== "string") {
    res.status(400).json({ error: "Missing path query parameter" });
    return;
  }

  const resolvedPath = path.resolve(filePath);

  if (!fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  const mimeType = lookup(resolvedPath) || "application/octet-stream";
  const allowedMimes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml", "image/bmp"];
  if (!allowedMimes.includes(mimeType)) {
    res.status(400).json({ error: "Not an image file" });
    return;
  }

  res.setHeader("Content-Type", mimeType);
  res.setHeader("Cache-Control", "public, max-age=3600");
  fs.createReadStream(resolvedPath).pipe(res);
});

export default router;
