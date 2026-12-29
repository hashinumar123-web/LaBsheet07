import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET /api/modules
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    "SELECT code, title, credits FROM modules ORDER BY code"
  );
  res.json(rows);
});

export default router;
