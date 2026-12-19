USE mati_groom_glow;

ALTER TABLE shops
  ADD COLUMN latitude DECIMAL(10,7) NULL AFTER opening_hours,
  ADD COLUMN longitude DECIMAL(10,7) NULL AFTER latitude,
  ADD COLUMN total_chairs SMALLINT UNSIGNED NOT NULL DEFAULT 1 AFTER longitude,
  ADD COLUMN available_chairs SMALLINT UNSIGNED NULL DEFAULT NULL AFTER total_chairs;
