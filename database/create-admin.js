import bcrypt from "bcrypt";
import { pool } from "../config/database.js";

const name = (process.env.BOOTSTRAP_ADMIN_NAME || "Mati Groom & Glow Admin").trim();
const email = (process.env.BOOTSTRAP_ADMIN_EMAIL || "").trim().toLowerCase();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || "";
let connection;
let lockAcquired = false;

try {
  if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
    throw new Error("Set a valid BOOTSTRAP_ADMIN_EMAIL and optional BOOTSTRAP_ADMIN_NAME.");
  }
  if (password.length < 12) {
    throw new Error("Set BOOTSTRAP_ADMIN_PASSWORD to a password with at least 12 characters.");
  }

  connection = await pool.getConnection();
  const [[lock]] = await connection.query("SELECT GET_LOCK('mati_groom_glow_admin_bootstrap', 10) AS acquired");
  lockAcquired = Number(lock.acquired) === 1;
  if (!lockAcquired) throw new Error("Could not acquire the administrator setup lock. Try again.");

  const [[existingAdmin]] = await connection.execute("SELECT id FROM users WHERE role='admin' LIMIT 1");
  if (existingAdmin) throw new Error("An administrator already exists; first-admin setup is disabled.");

  const [[existingUser]] = await connection.execute("SELECT id FROM users WHERE email=?", [email]);
  if (existingUser) throw new Error("That email is already registered. Use another address; this command will not change account roles.");

  const passwordHash = await bcrypt.hash(password, 12);
  await connection.execute(
    "INSERT INTO users (name,email,password_hash,role,account_status) VALUES (?,?,?,'admin','approved')",
    [name, email, passwordHash]
  );
  console.log(`Administrator created for ${email}. Remove the bootstrap environment variables now.`);
} catch (error) {
  console.error(`Administrator setup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (connection) {
    if (lockAcquired) await connection.query("SELECT RELEASE_LOCK('mati_groom_glow_admin_bootstrap')");
    connection.release();
  }
  await pool.end();
}
