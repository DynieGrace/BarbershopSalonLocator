import { pool } from "../config/database.js";
import { getPhoneError } from "../utils/validators.js";

export async function createHomeServiceRequest(req, res, next) {
  try {
    const shopId = Number(req.body.shopId);
    const serviceId = Number(req.body.serviceId);
    const requestedDate = typeof req.body.requestedDate === "string" ? req.body.requestedDate : "";
    const requestedTime = typeof req.body.requestedTime === "string" ? req.body.requestedTime : "";
    const homeAddress = typeof req.body.homeAddress === "string" ? req.body.homeAddress.trim() : "";
    const barangay = typeof req.body.barangay === "string" ? req.body.barangay.trim() : "";
    const customerPhone = typeof req.body.customerPhone === "string" ? req.body.customerPhone.trim() : "";
    const customerNote = typeof req.body.customerNote === "string" ? req.body.customerNote.trim() : "";

    if (!Number.isInteger(shopId) || shopId < 1 || !Number.isInteger(serviceId) || serviceId < 1) {
      return res.status(400).json({ error: "Choose a valid shop and service." });
    }
    // Appointment date/time values are entered in Philippine time (UTC+8, Mati City).
    const requestedAt = new Date(`${requestedDate}T${requestedTime}:00+08:00`);
    if (!isValidDate(requestedDate) || !isValidTime(requestedTime) ||
        !Number.isFinite(requestedAt.getTime()) || requestedAt.getTime() <= Date.now()) {
      return res.status(400).json({ error: "Choose a future date and a valid appointment time." });
    }
    const phoneError = getPhoneError(customerPhone, { required: true });
    if (!homeAddress || homeAddress.length > 255 || !barangay || barangay.length > 120 || phoneError || customerNote.length > 1000) {
      return res.status(400).json({
        error: phoneError || "Enter your home address, barangay, and a valid phone number. Notes must be 1000 characters or fewer."
      });
    }

    const [[shop]] = await pool.execute(
      `SELECT id,opening_hours,home_service_area,home_service_fee
       FROM shops WHERE id=? AND status='approved' AND home_service_available=1`,
      [shopId]
    );
    if (!shop) return res.status(404).json({ error: "This shop is not currently accepting home-service requests." });

    const [[service]] = await pool.execute(
      "SELECT id,name,price FROM services WHERE id=? AND shop_id=?",
      [serviceId, shopId]
    );
    if (!service) return res.status(400).json({ error: "Choose a service offered by this shop." });

    const hours = String(shop.opening_hours || "").match(/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/);
    if (hours && (requestedTime < hours[1] || requestedTime >= hours[2])) {
      return res.status(400).json({ error: `Choose a time within the shop's listed hours (${shop.opening_hours}).` });
    }

    const [result] = await pool.execute(
      `INSERT INTO home_service_requests
        (shop_id,service_id,customer_id,service_name,service_price,travel_fee,requested_date,requested_time,home_address,barangay,customer_phone,customer_note)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [shopId, service.id, req.session.user.id, service.name, service.price, shop.home_service_fee, requestedDate, requestedTime,
        homeAddress, barangay, customerPhone, customerNote || null]
    );
    res.status(201).json({
      id: result.insertId,
      status: "requested",
      message: "Request sent. The shop must confirm before your visit is booked."
    });
  } catch (error) {
    next(error);
  }
}

export async function customerHomeServiceRequests(req, res, next) {
  try {
    const [requests] = await pool.execute(
      `SELECT r.id,r.service_name,r.service_price,r.travel_fee,r.requested_date,r.requested_time,
              r.home_address,r.barangay,r.customer_phone,r.customer_note,r.status,r.response_note,
              r.created_at,s.id AS shop_id,s.name AS shop_name,s.address AS shop_address,
              s.latitude,s.longitude,s.phone AS shop_phone
       FROM home_service_requests r JOIN shops s ON s.id=r.shop_id
       WHERE r.customer_id=? ORDER BY r.requested_date DESC,r.requested_time DESC,r.created_at DESC`,
      [req.session.user.id]
    );
    res.json({ requests });
  } catch (error) {
    next(error);
  }
}

export async function ownerHomeServiceRequests(req, res, next) {
  try {
    const [requests] = await pool.execute(
      `SELECT r.id,r.service_name,r.service_price,r.travel_fee,r.requested_date,r.requested_time,
              r.home_address,r.barangay,r.customer_phone,r.customer_note,r.status,r.response_note,
              r.created_at,s.id AS shop_id,s.name AS shop_name,u.name AS customer_name
       FROM home_service_requests r
       JOIN shops s ON s.id=r.shop_id
       JOIN users u ON u.id=r.customer_id
       WHERE s.owner_id=?
       ORDER BY CASE r.status WHEN 'requested' THEN 0 WHEN 'accepted' THEN 1 ELSE 2 END,
                r.requested_date ASC,r.requested_time ASC`,
      [req.session.user.id]
    );
    res.json({ requests });
  } catch (error) {
    next(error);
  }
}

export async function updateOwnerRequestStatus(req, res, next) {
  const requestId = Number(req.params.id);
  if (!Number.isInteger(requestId) || requestId < 1) {
    return res.status(400).json({ error: "Invalid home-service request." });
  }
  const { status } = req.body || {};
  const responseNote = typeof req.body?.responseNote === "string" ? req.body.responseNote.trim() : "";
  if (!["accepted", "declined", "completed"].includes(status)) {
    return res.status(400).json({ error: "Choose a valid request action." });
  }
  if (responseNote.length > 500) {
    return res.status(400).json({ error: "Response notes must be 500 characters or fewer." });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [[request]] = await connection.execute(
      `SELECT r.status,r.response_note FROM home_service_requests r
       JOIN shops s ON s.id=r.shop_id
       WHERE r.id=? AND s.owner_id=? FOR UPDATE`,
      [requestId, req.session.user.id]
    );
    if (!request) {
      await connection.rollback();
      return res.status(404).json({ error: "Home-service request not found." });
    }

    const allowed = request.status === "requested"
      ? ["accepted", "declined"].includes(status)
      : request.status === "accepted" && status === "completed";
    if (!allowed) {
      await connection.rollback();
      return res.status(409).json({ error: "This request has already changed and cannot use that action." });
    }

    const finalNote = status === "completed" && !responseNote ? request.response_note : responseNote || null;
    await connection.execute(
      "UPDATE home_service_requests SET status=?,response_note=? WHERE id=?",
      [status, finalNote, requestId]
    );
    await connection.commit();
    res.json({ message: `Request ${status}.`, status });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
}

export async function cancelCustomerRequest(req, res, next) {
  try {
    const requestId = Number(req.params.id);
    if (!Number.isInteger(requestId) || requestId < 1) {
      return res.status(400).json({ error: "Invalid home-service request." });
    }
    const [result] = await pool.execute(
      `UPDATE home_service_requests SET status='cancelled'
       WHERE id=? AND customer_id=? AND status IN ('requested','accepted')`,
      [requestId, req.session.user.id]
    );
    if (!result.affectedRows) {
      const [[request]] = await pool.execute(
        "SELECT id FROM home_service_requests WHERE id=? AND customer_id=?",
        [requestId, req.session.user.id]
      );
      if (!request) return res.status(404).json({ error: "Home-service request not found." });
      return res.status(409).json({ error: "This request can no longer be cancelled." });
    }
    res.json({ message: "Request cancelled.", status: "cancelled" });
  } catch (error) {
    next(error);
  }
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isValidTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
