USE mati_groom_glow;

ALTER TABLE users
  ADD COLUMN account_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved' AFTER role,
  ADD INDEX idx_users_account_status (account_status);
