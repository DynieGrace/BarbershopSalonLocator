import { pool } from "../config/database.js";

export async function listBookmarks(req, res, next) {
  try {
    const [shops] = await pool.execute(
      `SELECT s.id,s.name,s.description,s.address,s.barangay,s.phone,s.opening_hours,s.latitude,s.longitude,
              s.total_chairs,s.available_chairs,s.status,c.name AS category,
              s.home_service_available,s.home_service_area,s.home_service_fee,
              COALESCE(AVG(r.rating),0) AS average_rating, COUNT(DISTINCT r.id) AS review_count,
              (SELECT MIN(service.price) FROM services service WHERE service.shop_id=s.id) AS lowest_price,
              (SELECT MAX(service.price) FROM services service WHERE service.shop_id=s.id) AS highest_price,
              (SELECT image_path FROM shop_images WHERE shop_id=s.id ORDER BY id LIMIT 1) AS image_path,
              b.created_at AS bookmarked_at
       FROM bookmarks b
       JOIN shops s ON s.id=b.shop_id AND s.status='approved'
       JOIN categories c ON c.id=s.category_id
       LEFT JOIN reviews r ON r.shop_id=s.id
       WHERE b.user_id=?
       GROUP BY s.id,c.name,b.created_at
       ORDER BY b.created_at DESC`, [req.session.user.id]
    );
    res.json({ shops });
  } catch (error) { next(error); }
}

export async function addBookmark(req, res, next) {
  try {
    const shopId = Number(req.params.id);
    if (!Number.isInteger(shopId) || shopId < 1) return res.status(400).json({ error: "Invalid shop." });
    const [[shop]] = await pool.execute("SELECT id FROM shops WHERE id=? AND status='approved'", [shopId]);
    if (!shop) return res.status(404).json({ error: "Approved shop not found." });
    await pool.execute("INSERT IGNORE INTO bookmarks (user_id,shop_id) VALUES (?,?)", [req.session.user.id, shopId]);
    res.status(201).json({ bookmarked: true, message: "Shop saved to your bookmarks." });
  } catch (error) { next(error); }
}

export async function removeBookmark(req, res, next) {
  try {
    const shopId = Number(req.params.id);
    if (!Number.isInteger(shopId) || shopId < 1) return res.status(400).json({ error: "Invalid shop." });
    await pool.execute("DELETE FROM bookmarks WHERE user_id=? AND shop_id=?", [req.session.user.id, shopId]);
    res.json({ bookmarked: false, message: "Bookmark removed." });
  } catch (error) { next(error); }
}

export async function customerReviews(req, res, next) {
  try {
    const [reviews] = await pool.execute(
      `SELECT r.id,r.rating,r.comment,r.created_at,s.id AS shop_id,s.name AS shop_name,u.name AS reviewer_name
       FROM reviews r JOIN shops s ON s.id=r.shop_id JOIN users u ON u.id=r.user_id
       WHERE s.status='approved' AND r.user_id=?
       ORDER BY r.created_at DESC`, [req.session.user.id]
    );
    res.json({ reviews });
  } catch (error) { next(error); }
}
