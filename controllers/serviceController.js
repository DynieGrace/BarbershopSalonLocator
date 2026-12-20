import { pool } from "../config/database.js";
import { httpError } from "../utils/validators.js";

const SERVICE_PRICE_LIMIT = 99999999.99;

async function shopForServiceManagement(shopId, user) {
  const [[shop]] = await pool.execute("SELECT id, owner_id FROM shops WHERE id=?", [shopId]);
  if (!shop) throw httpError("Shop not found.", 404);
  if (user.role !== "admin" && shop.owner_id !== user.id) {
    throw httpError("You may only manage services for your own shop.", 403);
  }
  return shop;
}

async function serviceForManagement(serviceId, user) {
  const [[service]] = await pool.execute(
    `SELECT sv.id, sv.shop_id, s.owner_id
     FROM services sv JOIN shops s ON s.id=sv.shop_id
     WHERE sv.id=?`,
    [serviceId]
  );
  if (!service) throw httpError("Service not found.", 404);
  if (user.role !== "admin" && service.owner_id !== user.id) {
    throw httpError("You may only manage services for your own shop.", 403);
  }
  return service;
}

function validateServiceInput(body = {}) {
  const source = body && typeof body === "object" ? body : {};
  const name = typeof source.name === "string" ? source.name.trim() : "";
  const description = typeof source.description === "string" ? source.description.trim() : "";
  const price = Number(source.price);
  const rawDuration = source.durationMinutes;
  const duration = rawDuration === null || rawDuration === undefined || rawDuration === ""
    ? null
    : Number(rawDuration);
  if (!name || name.length > 120 || description.length > 255 ||
      !Number.isFinite(price) || price < 0 || price > SERVICE_PRICE_LIMIT ||
      (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 1440))) {
    throw httpError("Each service needs a valid name, price, and optional duration (1–1440 minutes).");
  }
  return { name, description, price, durationMinutes: duration };
}

async function markShopForReview(shopId) {
  await pool.execute(
    "UPDATE shops SET status='pending', rejection_reason=NULL WHERE id=?",
    [shopId]
  );
}

export async function listServices(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT sv.* FROM services sv
       JOIN shops s ON s.id=sv.shop_id
       WHERE s.status='approved'
       ORDER BY sv.name`
    );
    res.json({ services: rows });
  } catch (error) { next(error); }
}

export async function createService(req, res, next) {
  try {
    const shopId = Number(req.body?.shopId);
    if (!Number.isInteger(shopId) || shopId < 1) {
      return res.status(400).json({ error: "Choose a valid shop." });
    }
    await shopForServiceManagement(shopId, req.session.user);
    const data = validateServiceInput(req.body);
    const [result] = await pool.execute(
      "INSERT INTO services (shop_id,name,description,price,duration_minutes) VALUES (?,?,?,?,?)",
      [shopId, data.name, data.description, data.price, data.durationMinutes]
    );
    await markShopForReview(shopId);
    res.status(201).json({
      id: result.insertId,
      message: "Service added. The listing is queued for administrator review."
    });
  } catch (error) { next(error); }
}

export async function updateService(req, res, next) {
  try {
    const serviceId = Number(req.params.id);
    if (!Number.isInteger(serviceId) || serviceId < 1) {
      return res.status(400).json({ error: "Invalid service." });
    }
    const service = await serviceForManagement(serviceId, req.session.user);
    const data = validateServiceInput(req.body);
    await pool.execute(
      "UPDATE services SET name=?,description=?,price=?,duration_minutes=? WHERE id=?",
      [data.name, data.description, data.price, data.durationMinutes, serviceId]
    );
    await markShopForReview(service.shop_id);
    res.json({ message: "Service updated. The listing is queued for administrator review." });
  } catch (error) { next(error); }
}

export async function deleteService(req, res, next) {
  try {
    const serviceId = Number(req.params.id);
    if (!Number.isInteger(serviceId) || serviceId < 1) {
      return res.status(400).json({ error: "Invalid service." });
    }
    const service = await serviceForManagement(serviceId, req.session.user);
    const [[counts]] = await pool.execute(
      "SELECT COUNT(*) AS total FROM services WHERE shop_id=?",
      [service.shop_id]
    );
    if (Number(counts.total) <= 1) {
      return res.status(400).json({ error: "Each listing must keep at least one service. Edit the listing to replace services instead." });
    }
    await pool.execute("DELETE FROM services WHERE id=?", [serviceId]);
    await markShopForReview(service.shop_id);
    res.status(204).end();
  } catch (error) { next(error); }
}
