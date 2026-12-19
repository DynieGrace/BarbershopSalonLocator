import { pool } from "../config/database.js";

export async function requireShopOwnership(req, res, next) {
  try {
    const [rows] = await pool.execute("SELECT owner_id FROM shops WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Shop not found." });
    if (req.session.user.role !== "admin" && rows[0].owner_id !== req.session.user.id) {
      return res.status(403).json({ error: "You may only modify your own shop." });
    }
    next();
  } catch (error) {
    next(error);
  }
}
