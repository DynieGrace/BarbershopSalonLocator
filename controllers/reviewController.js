import { pool } from "../config/database.js";

export async function listReviews(req, res, next) {
  try {
    const shopId = Number(req.params.shopId);
    if (!Number.isInteger(shopId) || shopId < 1) {
      return res.status(400).json({ error: "Invalid shop." });
    }
    const [[shop]] = await pool.execute("SELECT id FROM shops WHERE id=? AND status='approved'", [shopId]);
    if (!shop) return res.status(404).json({ error: "Approved shop not found." });
    const [rows] = await pool.execute(
      `SELECT r.*,u.name AS reviewer_name FROM reviews r JOIN users u ON u.id=r.user_id
       WHERE r.shop_id=? ORDER BY r.created_at DESC`, [shopId]);
    res.json({ reviews: rows });
  } catch (error) { next(error); }
}

export async function createReview(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const shopId = Number(body.shopId);
    const numericRating = Number(body.rating);
    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    if (!Number.isInteger(shopId) || shopId < 1 || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: "A valid shop and rating from 1 to 5 are required." });
    }
    if (comment.length > 1000) return res.status(400).json({ error: "Review comments must be 1000 characters or fewer." });
    const [[shop]] = await pool.execute("SELECT id FROM shops WHERE id=? AND status='approved'", [shopId]);
    if (!shop) return res.status(404).json({ error: "Approved shop not found." });
    try {
      const [result] = await pool.execute(
        "INSERT INTO reviews (shop_id,user_id,rating,comment) VALUES (?,?,?,?)",
        [shopId, req.session.user.id, numericRating, comment]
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
    const reviewId = Number(req.params.id);
    if (!Number.isInteger(reviewId) || reviewId < 1) {
      return res.status(400).json({ error: "Invalid review." });
    }
    const [rows] = await pool.execute("SELECT user_id FROM reviews WHERE id=?", [reviewId]);
    if (!rows.length) return res.status(404).json({ error: "Review not found." });
    if (req.session.user.role !== "admin" && rows[0].user_id !== req.session.user.id) {
      return res.status(403).json({ error: "You may only delete your own review." });
    }
    await pool.execute("DELETE FROM reviews WHERE id=?", [reviewId]);
    res.status(204).end();
  } catch (error) { next(error); }
}
