import bcrypt from "bcrypt";
import { pool } from "../config/database.js";
import {
  deleteStoredUpload,
  removeUploadedFiles,
  uploadedImageUrl,
  validateUploadedImage
} from "../middleware/uploadMiddleware.js";
import { getPhoneError, isValidEmail } from "../utils/validators.js";

const safeUser = ({ id, name, email, phone, profile_image = null, role, account_status, created_at }) => ({
  id, name, email, phone, profile_image, role, account_status, created_at
});
const roleLabels = { customer: "Customer", owner: "Shop Owner", admin: "Administrator" };

export async function register(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role || "customer";
    const { termsAccepted } = body;

    if (!name || name.length > 120) {
      return res.status(400).json({ error: "Full name is required and must be 120 characters or fewer." });
    }
    if (!email || email.length > 190 || !isValidEmail(email)) {
      return res.status(400).json({ error: "Enter a valid email address." });
    }
    const phoneError = getPhoneError(phone);
    if (phoneError) return res.status(400).json({ error: phoneError });
    if (!password || password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }
    if (!["customer", "owner"].includes(role)) return res.status(400).json({ error: "Invalid account type." });
    if (termsAccepted !== true) return res.status(400).json({ error: "Terms acceptance is required." });
    const [existing] = await pool.execute("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length) return res.status(409).json({ error: "Email is already registered." });
    const passwordHash = await bcrypt.hash(password, 10);
    const accountStatus = role === "owner" ? "pending" : "approved";
    const [result] = await pool.execute(
      "INSERT INTO users (name,email,phone,password_hash,role,account_status) VALUES (?,?,?,?,?,?)",
      [name, email, phone, passwordHash, role, accountStatus]
    );
    res.status(201).json({
      id: result.insertId,
      accountStatus,
      message: role === "owner"
        ? "Shop Owner account created. Wait for administrator approval before signing in."
        : "Registration successful."
    });
  } catch (error) { next(error); }
}

export async function login(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const { role } = body;
    if (!email || !password) return res.status(400).json({ error: "Email and password are required." });
    if (role && !["customer", "owner"].includes(role)) {
      return res.status(400).json({ error: "Choose Customer or Shop Owner in Log in as." });
    }
    const [rows] = await pool.execute("SELECT * FROM users WHERE email = ?", [email]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    const account = rows[0];
    const accountStatus = account.account_status || "approved";
    if (account.role === "owner" && accountStatus !== "approved") {
      return res.status(403).json({
        error: accountStatus === "rejected"
          ? "Your Shop Owner account was not approved. Please contact the administrator."
          : "Your Shop Owner account is awaiting administrator approval.",
        accountStatus
      });
    }
    if (account.role !== "admin" && role && account.role !== role) {
      const label = roleLabels[account.role] || "account";
      return res.status(403).json({ error: `This account is registered as ${label}. Choose ${label} in Log in as.` });
    }
    req.session.user = safeUser(account);
    res.json({ user: req.session.user });
  } catch (error) { next(error); }
}

export function logout(req, res) {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.status(204).end();
  });
}

export async function me(req, res, next) {
  if (!req.session?.user) return res.json({ user: null });
  try {
    const [rows] = await pool.execute(
      "SELECT id,name,email,phone,profile_image,role,account_status,created_at FROM users WHERE id=?",
      [req.session.user.id]
    );
    if (!rows.length) return res.json({ user: null });
    req.session.user = safeUser(rows[0]);
    res.json({ user: req.session.user });
  } catch (error) { next(error); }
}

export async function updateProfile(req, res, next) {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    if (!name || name.length > 120) {
      return res.status(400).json({ error: "Full name is required and must be 120 characters or fewer." });
    }
    const phoneError = getPhoneError(phone);
    if (phoneError) return res.status(400).json({ error: phoneError });
    const userId = req.session.user.id;
    await pool.execute("UPDATE users SET name = ?, phone = ? WHERE id = ?", [name, phone, userId]);
    const [[account]] = await pool.execute(
      "SELECT id,name,email,phone,profile_image,role,account_status,created_at FROM users WHERE id = ?",
      [userId]
    );
    req.session.user = safeUser(account || { ...req.session.user, name, phone });
    res.json({ user: req.session.user });
  } catch (error) { next(error); }
}

export async function uploadProfileImage(req, res, next) {
  let saved = false;
  try {
    if (!req.file) return res.status(400).json({ error: "Choose a profile picture to upload." });
    const validationError = await validateUploadedImage(req.file);
    if (validationError) {
      removeUploadedFiles([req.file]);
      return res.status(400).json({ error: validationError });
    }
    const userId = req.session.user.id;
    const [rows] = await pool.execute("SELECT profile_image FROM users WHERE id = ?", [userId]);
    if (!rows.length) {
      removeUploadedFiles([req.file]);
      return res.status(404).json({ error: "User account not found." });
    }
    const newPath = uploadedImageUrl(req.file, "profiles");
    await pool.execute("UPDATE users SET profile_image = ? WHERE id = ?", [newPath, userId]);
    saved = true;
    await deleteStoredUpload(rows[0].profile_image);
    req.session.user = { ...req.session.user, profile_image: newPath };
    res.json({ user: req.session.user, message: "Profile picture updated." });
  } catch (error) {
    if (req.file && !saved) removeUploadedFiles([req.file]);
    next(error);
  }
}

export async function deleteProfileImage(req, res, next) {
  try {
    const userId = req.session.user.id;
    const [rows] = await pool.execute("SELECT profile_image FROM users WHERE id = ?", [userId]);
    if (!rows.length) return res.status(404).json({ error: "User account not found." });
    await pool.execute("UPDATE users SET profile_image = NULL WHERE id = ?", [userId]);
    await deleteStoredUpload(rows[0].profile_image);
    req.session.user = { ...req.session.user, profile_image: null };
    res.json({ user: req.session.user, message: "Profile picture removed." });
  } catch (error) { next(error); }
}
