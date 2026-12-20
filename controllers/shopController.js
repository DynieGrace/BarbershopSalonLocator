import { pool } from "../config/database.js";
import {
  deleteStoredUpload,
  MAX_SHOP_IMAGES,
  removeUploadedFiles,
  uploadedImageUrl,
  validateUploadedImage
} from "../middleware/uploadMiddleware.js";
import { getPhoneError, httpError } from "../utils/validators.js";

async function shopImagesFor(shopId) {
  const [images] = await pool.execute(
    "SELECT id,image_path FROM shop_images WHERE shop_id=? ORDER BY id",
    [shopId]
  );
  return images;
}

export async function listShops(req, res, next) {
  try {
    const { search = "", category = "", sort = "newest", availableOnly = "" } = req.query;
    const where = ["s.status = 'approved'"];
    const params = [];
    if (search.trim()) {
      const like = `%${search.trim()}%`;
      where.push("(s.name LIKE ? OR s.description LIKE ? OR s.address LIKE ? OR s.barangay LIKE ? OR EXISTS (SELECT 1 FROM services sv WHERE sv.shop_id=s.id AND sv.name LIKE ?))");
      params.push(like, like, like, like, like);
    }
    if (category) { where.push("c.name = ?"); params.push(category); }
    if (availableOnly === "1") where.push("s.available_chairs > 0");
    const order = sort === "name" ? "s.name ASC" : "s.created_at DESC";
    const [shops] = await pool.execute(
      `SELECT s.id,s.name,s.description,s.address,s.barangay,s.phone,s.opening_hours,s.latitude,s.longitude,
              s.total_chairs,s.available_chairs,s.status,c.name AS category,
              s.home_service_available,s.home_service_area,s.home_service_fee,
              s.created_at, COALESCE(AVG(r.rating),0) AS average_rating,
              COUNT(DISTINCT r.id) AS review_count,
              (SELECT MIN(service.price) FROM services service WHERE service.shop_id=s.id) AS lowest_price,
              (SELECT MAX(service.price) FROM services service WHERE service.shop_id=s.id) AS highest_price,
              (SELECT image_path FROM shop_images WHERE shop_id=s.id ORDER BY id LIMIT 1) AS image_path
       FROM shops s JOIN categories c ON c.id=s.category_id
       LEFT JOIN reviews r ON r.shop_id=s.id
       WHERE ${where.join(" AND ")}
       GROUP BY s.id,c.name ORDER BY ${order}`,
      params
    );
    res.json({ shops });
  } catch (error) { next(error); }
}

export async function getShop(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT s.*,c.name AS category,u.name AS owner_name
       FROM shops s JOIN categories c ON c.id=s.category_id JOIN users u ON u.id=s.owner_id
       WHERE s.id=? AND s.status='approved'`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Approved shop not found." });
    const [services] = await pool.execute("SELECT * FROM services WHERE shop_id=? ORDER BY name", [req.params.id]);
    const [reviews] = await pool.execute(
      `SELECT r.*,u.name AS reviewer_name FROM reviews r JOIN users u ON u.id=r.user_id
       WHERE r.shop_id=? ORDER BY r.created_at DESC`, [req.params.id]
    );
    const [images] = await pool.execute("SELECT id,image_path FROM shop_images WHERE shop_id=? ORDER BY id", [req.params.id]);
    let bookmarked = false;
    if (req.session?.user?.role === "customer") {
      const [[row]] = await pool.execute(
        "SELECT 1 AS saved FROM bookmarks WHERE user_id=? AND shop_id=?",
        [req.session.user.id, req.params.id]
      );
      bookmarked = Boolean(row);
    }
    res.json({ shop: { ...rows[0], services, reviews, images, bookmarked } });
  } catch (error) { next(error); }
}

async function validateShopPayload(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  const name = typeof source.name === "string" ? source.name.trim() : "";
  if (name.length < 3 || name.length > 160) throw httpError("Business name must be between 3 and 160 characters.");
  const description = typeof source.description === "string" ? source.description.trim() : "";
  if (!description || description.length > 2000) throw httpError("About your business is required and must be 2000 characters or fewer.");
  const address = typeof source.address === "string" ? source.address.trim() : "";
  if (!address || address.length > 255) throw httpError("Street address is required and must be 255 characters or fewer.");
  const barangay = typeof source.barangay === "string" ? source.barangay.trim() : "";
  if (barangay.length > 120) throw httpError("Barangay must be 120 characters or fewer.");
  const phone = typeof source.phone === "string" ? source.phone.trim() : "";
  const phoneError = getPhoneError(phone);
  if (phoneError) throw httpError(phoneError);
  const categoryId = Number(source.categoryId);
  if (!Number.isInteger(categoryId) || categoryId < 1) throw httpError("Choose a business type.");
  const [[category]] = await pool.execute("SELECT id FROM categories WHERE id=?", [categoryId]);
  if (!category) throw httpError("Choose a valid business type.");
  const openingHours = typeof source.openingHours === "string" ? source.openingHours.trim() : "";
  const hoursMatch = openingHours.match(/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/);
  if (!hoursMatch) throw httpError("Enter valid opening and closing times (HH:MM-HH:MM).");
  if (hoursMatch[2] <= hoursMatch[1]) throw httpError("Closing time must be after opening time.");
  const location = validateLocation(source.latitude ?? null, source.longitude ?? null);
  const chairs = validateChairs(source.totalChairs ?? 1, source.availableChairs ?? 0);
  const homeService = validateHomeService(source.homeServiceAvailable ?? false, source.homeServiceArea ?? "", source.homeServiceFee ?? 0);
  const services = validateServices(source.services ?? []);
  return { name, description, categoryId, address, barangay, phone, openingHours, location, chairs, homeService, services };
}

export async function createShop(req, res, next) {
  try {
    const data = await validateShopPayload(req.body);
    let connection;
    try {
      connection = await pool.getConnection();
      await connection.beginTransaction();
      const [result] = await connection.execute(
        `INSERT INTO shops
          (owner_id,category_id,name,description,address,barangay,phone,opening_hours,latitude,longitude,total_chairs,available_chairs,
           home_service_available,home_service_area,home_service_fee,status)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'pending')`,
        [req.session.user.id, data.categoryId, data.name, data.description, data.address, data.barangay, data.phone,
          data.openingHours, data.location.latitude, data.location.longitude, data.chairs.total, data.chairs.available,
          data.homeService.available, data.homeService.area, data.homeService.fee]
      );
      for (const service of data.services) {
        await connection.execute(
          "INSERT INTO services (shop_id,name,description,price,duration_minutes) VALUES (?,?,?,?,?)",
          [result.insertId, service.name, service.description, service.price, service.durationMinutes]
        );
      }
      await connection.commit();
      res.status(201).json({ id: result.insertId, status: "pending", message: "Shop submitted for administrator approval." });
    } catch (error) {
      if (connection) await connection.rollback();
      throw error;
    } finally {
      if (connection) connection.release();
    }
  } catch (error) { next(error); }
}

export async function updateShop(req, res, next) {
  try {
    const data = await validateShopPayload(req.body);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute(
        `UPDATE shops SET name=?,description=?,category_id=?,address=?,barangay=?,phone=?,opening_hours=?,latitude=?,longitude=?,
         total_chairs=?,available_chairs=?,home_service_available=?,home_service_area=?,home_service_fee=?,
         status='pending',rejection_reason=NULL
         WHERE id=?`,
        [data.name,data.description,data.categoryId,data.address,data.barangay,data.phone,data.openingHours,
          data.location.latitude,data.location.longitude,data.chairs.total,data.chairs.available,
          data.homeService.available,data.homeService.area,data.homeService.fee,req.params.id]
      );
      await connection.execute("DELETE FROM services WHERE shop_id=?", [req.params.id]);
      for (const service of data.services) {
        await connection.execute(
          "INSERT INTO services (shop_id,name,description,price,duration_minutes) VALUES (?,?,?,?,?)",
          [req.params.id,service.name,service.description,service.price,service.durationMinutes]
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally { connection.release(); }
    res.json({ message: "Shop updated and queued for review." });
  } catch (error) { next(error); }
}

export async function updateShopAvailability(req, res, next) {
  const rawAvailable = req.body?.availableChairs;
  const available = Number(rawAvailable);
  if (rawAvailable === null || rawAvailable === undefined || rawAvailable === "" ||
      !Number.isInteger(available) || available < 0 || available > 500) {
    return res.status(400).json({ error: "Available chairs must be a whole number between zero and 500." });
  }
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [shops] = await connection.execute("SELECT total_chairs FROM shops WHERE id=? FOR UPDATE", [req.params.id]);
    if (!shops.length) {
      await connection.rollback();
      return res.status(404).json({ error: "Shop not found." });
    }
    if (available > Number(shops[0].total_chairs)) {
      await connection.rollback();
      return res.status(400).json({ error: "Available chairs cannot exceed the total number of chairs." });
    }
    await connection.execute("UPDATE shops SET available_chairs=? WHERE id=?", [available, req.params.id]);
    await connection.commit();
    res.json({ message: "Chair availability updated.", availableChairs: available });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
}

function validateLocation(latitude, longitude) {
  const hasLatitude = latitude !== null && latitude !== "";
  const hasLongitude = longitude !== null && longitude !== "";
  if (hasLatitude !== hasLongitude) {
    throw Object.assign(new Error("Choose a map location or leave both coordinates empty."), { status: 400, expose: true });
  }
  if (!hasLatitude) return { latitude: null, longitude: null };
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw Object.assign(new Error("Map coordinates are invalid."), { status: 400, expose: true });
  }
  return { latitude: lat, longitude: lng };
}

function validateChairs(totalChairs, availableChairs) {
  const total = Number(totalChairs);
  const available = Number(availableChairs);
  if (!Number.isInteger(total) || total < 1 || total > 500 ||
      !Number.isInteger(available) || available < 0 || available > total) {
    throw Object.assign(new Error("Chair counts must be whole numbers, with available chairs between zero and total chairs."), { status: 400, expose: true });
  }
  return { total, available };
}

function validateHomeService(available, area, fee) {
  const serviceArea = typeof area === "string" ? area.trim() : "";
  const travelFee = Number(fee);
  if (typeof available !== "boolean" || !Number.isFinite(travelFee) || travelFee < 0 || travelFee > 999999.99) {
    throw Object.assign(new Error("Enter a valid home-service option and travel fee."), { status: 400, expose: true });
  }
  if (available && !serviceArea) {
    throw Object.assign(new Error("Enter the barangays or areas where you offer home service."), { status: 400, expose: true });
  }
  if (serviceArea.length > 255) {
    throw Object.assign(new Error("Home-service coverage must be 255 characters or fewer."), { status: 400, expose: true });
  }
  return {
    available,
    area: available ? serviceArea : null,
    fee: available ? travelFee : 0
  };
}

function validateServices(services) {
  if (!Array.isArray(services) || !services.length) {
    throw Object.assign(new Error("Add at least one service to your listing."), { status: 400, expose: true });
  }
  return services.map((service) => {
    if (!service || typeof service !== "object") {
      throw Object.assign(new Error("Each service needs a valid name, price, and optional duration."), { status: 400, expose: true });
    }
    const name = typeof service.name === "string" ? service.name.trim() : "";
    const price = Number(service.price);
    const duration = service.durationMinutes === null || service.durationMinutes === "" || service.durationMinutes === undefined
      ? null
      : Number(service.durationMinutes);
    const description = typeof service.description === "string" ? service.description.trim() : "";
    if (!name || name.length > 120 || !Number.isFinite(price) || price < 0 ||
        price > 99999999.99 || description.length > 255 ||
        (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 1440))) {
      throw Object.assign(new Error("Each service needs a valid name, price, and optional duration."), { status: 400, expose: true });
    }
    return {
      name,
      description,
      price,
      durationMinutes: duration
    };
  });
}

export async function deleteShop(req, res, next) {
  try {
    const [images] = await pool.execute("SELECT image_path FROM shop_images WHERE shop_id=?", [req.params.id]);
    const [result] = await pool.execute("DELETE FROM shops WHERE id=?", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: "Shop not found." });
    for (const image of images) await deleteStoredUpload(image.image_path);
    res.status(204).end();
  } catch (error) { next(error); }
}

export async function uploadShopImages(req, res, next) {
  const files = Array.isArray(req.files) ? req.files : [];
  let persisted = false;
  try {
    if (!files.length) return res.status(400).json({ error: "Choose at least one image to upload." });
    for (const file of files) {
      const validationError = await validateUploadedImage(file);
      if (validationError) {
        removeUploadedFiles(files);
        return res.status(400).json({ error: validationError });
      }
    }
    const shopId = req.params.id;
    const [[existing]] = await pool.execute(
      "SELECT COUNT(*) AS total FROM shop_images WHERE shop_id=?",
      [shopId]
    );
    const existingCount = Number(existing?.total) || 0;
    if (existingCount + files.length > MAX_SHOP_IMAGES) {
      removeUploadedFiles(files);
      const remaining = Math.max(0, MAX_SHOP_IMAGES - existingCount);
      return res.status(400).json({
        error: remaining
          ? `This shop can have up to ${MAX_SHOP_IMAGES} photos. You can add ${remaining} more.`
          : `This shop already has the maximum of ${MAX_SHOP_IMAGES} photos. Delete a photo before adding more.`
      });
    }
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      for (const file of files) {
        await connection.execute(
          "INSERT INTO shop_images (shop_id,image_path) VALUES (?,?)",
          [shopId, uploadedImageUrl(file, "shops")]
        );
      }
      await connection.commit();
      persisted = true;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    const images = await shopImagesFor(shopId);
    res.status(201).json({
      message: `${files.length} shop photo${files.length === 1 ? "" : "s"} uploaded.`,
      images
    });
  } catch (error) {
    if (!persisted) removeUploadedFiles(files);
    next(error);
  }
}

export async function replaceShopImage(req, res, next) {
  const file = req.file;
  let persisted = false;
  try {
    if (!file) return res.status(400).json({ error: "Choose a replacement image." });
    const validationError = await validateUploadedImage(file);
    if (validationError) {
      removeUploadedFiles([file]);
      return res.status(400).json({ error: validationError });
    }
    const [rows] = await pool.execute(
      "SELECT id,image_path FROM shop_images WHERE id=? AND shop_id=?",
      [req.params.imageId, req.params.id]
    );
    if (!rows.length) {
      removeUploadedFiles([file]);
      return res.status(404).json({ error: "Shop photo not found for this shop." });
    }
    const newPath = uploadedImageUrl(file, "shops");
    await pool.execute(
      "UPDATE shop_images SET image_path=? WHERE id=? AND shop_id=?",
      [newPath, req.params.imageId, req.params.id]
    );
    persisted = true;
    await deleteStoredUpload(rows[0].image_path);
    const images = await shopImagesFor(req.params.id);
    res.json({ message: "Shop photo replaced.", images });
  } catch (error) {
    if (file && !persisted) removeUploadedFiles([file]);
    next(error);
  }
}

export async function deleteShopImage(req, res, next) {
  try {
    const [rows] = await pool.execute(
      "SELECT id,image_path FROM shop_images WHERE id=? AND shop_id=?",
      [req.params.imageId, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Shop photo not found for this shop." });
    await pool.execute(
      "DELETE FROM shop_images WHERE id=? AND shop_id=?",
      [req.params.imageId, req.params.id]
    );
    await deleteStoredUpload(rows[0].image_path);
    const images = await shopImagesFor(req.params.id);
    res.json({ message: "Shop photo deleted.", images });
  } catch (error) { next(error); }
}
