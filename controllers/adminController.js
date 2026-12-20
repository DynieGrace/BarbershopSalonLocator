import { pool } from "../config/database.js";

export async function ownerShops(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT s.*,c.name AS category,
              COALESCE(AVG(r.rating),0) AS average_rating,
              COUNT(DISTINCT r.id) AS review_count,
              (SELECT image_path FROM shop_images WHERE shop_id=s.id ORDER BY id LIMIT 1) AS image_path
       FROM shops s JOIN categories c ON c.id=s.category_id
       LEFT JOIN reviews r ON r.shop_id=s.id
       WHERE s.owner_id=? GROUP BY s.id,c.name ORDER BY s.created_at DESC`, [req.session.user.id]);
    const [services] = await pool.execute(
      `SELECT services.* FROM services JOIN shops ON shops.id=services.shop_id
       WHERE shops.owner_id=? ORDER BY services.name`, [req.session.user.id]);
    const [images] = await pool.execute(
      `SELECT si.id,si.shop_id,si.image_path FROM shop_images si
       JOIN shops s ON s.id=si.shop_id WHERE s.owner_id=? ORDER BY si.id`, [req.session.user.id]);
    const servicesByShop = new Map();
    for (const service of services) {
      if (!servicesByShop.has(service.shop_id)) servicesByShop.set(service.shop_id, []);
      servicesByShop.get(service.shop_id).push(service);
    }
    const imagesByShop = new Map();
    for (const image of images) {
      if (!imagesByShop.has(image.shop_id)) imagesByShop.set(image.shop_id, []);
      imagesByShop.get(image.shop_id).push({ id: image.id, image_path: image.image_path });
    }
    res.json({
      shops: rows.map((shop) => ({
        ...shop,
        services: servicesByShop.get(shop.id) || [],
        images: imagesByShop.get(shop.id) || []
      }))
    });
  } catch (error) { next(error); }
}

export async function ownerReviews(req, res, next) {
  try {
    const [reviews] = await pool.execute(
      `SELECT r.id,r.rating,r.comment,r.created_at,s.id AS shop_id,s.name AS shop_name,u.name AS reviewer_name
       FROM reviews r JOIN shops s ON s.id=r.shop_id JOIN users u ON u.id=r.user_id
       WHERE s.owner_id=? ORDER BY r.created_at DESC LIMIT 12`, [req.session.user.id]);
    res.json({ reviews });
  } catch (error) { next(error); }
}

export async function adminActivity(req, res, next) {
  try {
    const [shops] = await pool.execute(
      `SELECT s.id,s.name,s.status,s.created_at,c.name AS category,u.name AS owner_name
       FROM shops s JOIN categories c ON c.id=s.category_id JOIN users u ON u.id=s.owner_id
       ORDER BY s.created_at DESC LIMIT 5`);
    const [reviews] = await pool.execute(
      `SELECT r.id,r.rating,r.created_at,s.name AS shop_name,u.name AS reviewer_name
       FROM reviews r JOIN shops s ON s.id=r.shop_id JOIN users u ON u.id=r.user_id
       ORDER BY r.created_at DESC LIMIT 5`);
    const [requests] = await pool.execute(
      `SELECT r.id,r.service_name,r.status,r.created_at,s.name AS shop_name,u.name AS customer_name
       FROM home_service_requests r JOIN shops s ON s.id=r.shop_id JOIN users u ON u.id=r.customer_id
       ORDER BY r.created_at DESC LIMIT 5`);
    res.json({ activity: { shops, reviews, requests } });
  } catch (error) { next(error); }
}

async function attachShopServicesAndImages(rows) {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);
  const placeholders = ids.map(() => "?").join(",");
  const [services] = await pool.execute(
    `SELECT id,shop_id,name,description,price,duration_minutes
     FROM services WHERE shop_id IN (${placeholders}) ORDER BY name`,
    ids
  );
  const [images] = await pool.execute(
    `SELECT id,shop_id,image_path
     FROM shop_images WHERE shop_id IN (${placeholders}) ORDER BY id`,
    ids
  );
  const servicesByShop = new Map();
  for (const service of services) {
    if (!servicesByShop.has(service.shop_id)) servicesByShop.set(service.shop_id, []);
    servicesByShop.get(service.shop_id).push(service);
  }
  const imagesByShop = new Map();
  for (const image of images) {
    if (!imagesByShop.has(image.shop_id)) imagesByShop.set(image.shop_id, []);
    imagesByShop.get(image.shop_id).push({ id: image.id, image_path: image.image_path });
  }
  return rows.map((row) => ({
    ...row,
    services: servicesByShop.get(row.id) || [],
    images: imagesByShop.get(row.id) || []
  }));
}

export async function pendingShops(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT s.*,c.name AS category,u.name AS owner_name,u.email AS owner_email,
              (SELECT image_path FROM shop_images WHERE shop_id=s.id ORDER BY id LIMIT 1) AS image_path
       FROM shops s JOIN categories c ON c.id=s.category_id JOIN users u ON u.id=s.owner_id
       WHERE s.status='pending' ORDER BY s.created_at ASC`);
    res.json({ shops: await attachShopServicesAndImages(rows) });
  } catch (error) { next(error); }
}

export async function allShops(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT s.*,c.name AS category,u.name AS owner_name,u.email AS owner_email,
              COALESCE(AVG(r.rating),0) AS average_rating,
              COUNT(DISTINCT r.id) AS review_count,
              (SELECT image_path FROM shop_images WHERE shop_id=s.id ORDER BY id LIMIT 1) AS image_path,
              (SELECT COUNT(*) FROM services WHERE shop_id=s.id) AS service_count,
              (SELECT COUNT(*) FROM shop_images WHERE shop_id=s.id) AS image_count
       FROM shops s
       JOIN categories c ON c.id=s.category_id
       JOIN users u ON u.id=s.owner_id
       LEFT JOIN reviews r ON r.shop_id=s.id
       GROUP BY s.id,c.name,u.name,u.email
       ORDER BY FIELD(s.status,'pending','approved','rejected'), s.created_at DESC`
    );
    res.json({ shops: await attachShopServicesAndImages(rows) });
  } catch (error) { next(error); }
}

export async function approveShop(req, res, next) {
  try {
    const shopId = Number(req.params.id);
    if (!Number.isInteger(shopId) || shopId < 1) return res.status(400).json({ error: "Invalid shop." });
    const [result] = await pool.execute("UPDATE shops SET status='approved',rejection_reason=NULL WHERE id=?", [shopId]);
    if (!result.affectedRows) return res.status(404).json({ error: "Shop not found." });
    res.json({ message: "Shop approved." });
  } catch (error) { next(error); }
}

export async function rejectShop(req, res, next) {
  try {
    const shopId = Number(req.params.id);
    if (!Number.isInteger(shopId) || shopId < 1) return res.status(400).json({ error: "Invalid shop." });
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    if (!reason) return res.status(400).json({ error: "A rejection reason is required." });
    if (reason.length > 1000) return res.status(400).json({ error: "Rejection reason must be 1000 characters or fewer." });
    const [result] = await pool.execute("UPDATE shops SET status='rejected',rejection_reason=? WHERE id=?", [reason,shopId]);
    if (!result.affectedRows) return res.status(404).json({ error: "Shop not found." });
    res.json({ message: "Shop rejected." });
  } catch (error) { next(error); }
}

export async function adminStats(req, res, next) {
  try {
    const [[counts]] = await pool.execute(
      `SELECT
       (SELECT COUNT(*) FROM users) AS users,
       (SELECT COUNT(*) FROM shops) AS shops,
       (SELECT COUNT(*) FROM shops WHERE status='pending') AS pending,
       (SELECT COUNT(*) FROM shops WHERE status='approved') AS approved,
       (SELECT COUNT(*) FROM shops WHERE status='rejected') AS rejected,
       (SELECT COUNT(*) FROM users WHERE role='owner' AND account_status='pending') AS pendingOwners,
       (SELECT COUNT(*) FROM reviews) AS reviews,
       (SELECT COUNT(*) FROM home_service_requests) AS homeServiceRequests,
       (SELECT COUNT(*) FROM home_service_requests WHERE status='requested') AS pendingHomeServiceRequests`);
    res.json({ stats: counts });
  } catch (error) { next(error); }
}

export async function users(req, res, next) {
  try {
    const [rows] = await pool.execute("SELECT id,name,email,phone,role,account_status,created_at FROM users ORDER BY created_at DESC");
    res.json({ users: rows });
  } catch (error) { next(error); }
}

export async function approveOwnerAccount(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid user account." });
    const [rows] = await pool.execute("SELECT id,role,account_status FROM users WHERE id=?", [id]);
    if (!rows.length) return res.status(404).json({ error: "User account not found." });
    if (rows[0].role !== "owner") return res.status(400).json({ error: "Only Shop Owner accounts require approval." });
    await pool.execute("UPDATE users SET account_status='approved' WHERE id=?", [id]);
    res.json({ message: "Shop Owner account approved." });
  } catch (error) { next(error); }
}

export async function rejectOwnerAccount(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid user account." });
    const [rows] = await pool.execute("SELECT id,role,account_status FROM users WHERE id=?", [id]);
    if (!rows.length) return res.status(404).json({ error: "User account not found." });
    if (rows[0].role !== "owner") return res.status(400).json({ error: "Only Shop Owner accounts require approval." });
    if (rows[0].account_status === "approved") return res.status(400).json({ error: "Only pending Shop Owner accounts can be rejected." });
    await pool.execute("UPDATE users SET account_status='rejected' WHERE id=?", [id]);
    res.json({ message: "Shop Owner account rejected." });
  } catch (error) { next(error); }
}

export async function categories(req, res, next) {
  try {
    const [rows] = await pool.execute("SELECT * FROM categories ORDER BY name");
    res.json({ categories: rows });
  } catch (error) { next(error); }
}
