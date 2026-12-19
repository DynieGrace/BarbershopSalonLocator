import { pool } from "../config/database.js";

export async function listServices(req, res, next) {
  try {
    const [rows] = await pool.execute("SELECT * FROM services ORDER BY name");
    res.json({ services: rows });
  } catch (error) { next(error); }
}

export async function createService(req, res, next) {
  try {
    const { shopId, name, description = "", price, durationMinutes = null } = req.body;
    if (!shopId || !name?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ error: "Shop, name, and a valid non-negative price are required." });
    }
    const [result] = await pool.execute(
      "INSERT INTO services (shop_id,name,description,price,duration_minutes) VALUES (?,?,?,?,?)",
      [shopId, name.trim(), description, Number(price), durationMinutes]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) { next(error); }
}

export async function updateService(req, res, next) {
  try {
    const { name, description = "", price, durationMinutes = null } = req.body;
    if (!name?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ error: "Name and a valid non-negative price are required." });
    }
    await pool.execute("UPDATE services SET name=?,description=?,price=?,duration_minutes=? WHERE id=?",
      [name.trim(),description,Number(price),durationMinutes,req.params.id]);
    res.json({ message: "Service updated." });
  } catch (error) { next(error); }
}

export async function deleteService(req, res, next) {
  try {
    await pool.execute("DELETE FROM services WHERE id=?", [req.params.id]);
    res.status(204).end();
  } catch (error) { next(error); }
}
