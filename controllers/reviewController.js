import { pool } from "../config/database.js";

export async function listReviews(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT r.*,u.name AS reviewer_name FROM reviews r JOIN users u ON u.id=r.user_id
       WHERE r.shop_id=? ORDER BY r.created_at DESC`, [req.params.shopId]);
    res.json({ reviews: rows });
  } catch (error) { next(error); }
}

export async function createReview(req, res, next) {
  try {
    const { shopId, rating, comment = "" } = req.body;
    const numericRating = Number(rating);
    if (!shopId || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: "A valid shop and rating from 1 to 5 are required." });
    }
    if (comment.length > 1000) return res.status(400).json({ error: "Review comments must be 1000 characters or fewer." });
    try {
      const [result] = await pool.execute(
        "INSERT INTO reviews (shop_id,user_id,rating,comment) VALUES (?,?,?,?)",
        [shopId, req.session.user.id, numericRating, comment.trim()]
      );
      res.status(201).json({ id: result.insertId });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "You have already reviewed this shop." });
      throw error;
    }
  } catch (error) { next(error); }
}

export async function deleteReview(req, res, next) {
  try {
    const [rows] = await pool.execute("SELECT user_id FROM reviews WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Review not found." });
    if (req.session.user.role !== "admin" && rows[0].user_id !== req.session.user.id) {
      return res.status(403).json({ error: "You may only delete your own review." });
    }
    await pool.execute("DELETE FROM reviews WHERE id=?", [req.params.id]);
    res.status(204).end();
  } catch (error) { next(error); }
}
