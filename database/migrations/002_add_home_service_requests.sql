USE mati_groom_glow;

ALTER TABLE shops
  ADD COLUMN home_service_available TINYINT(1) NOT NULL DEFAULT 0 AFTER available_chairs,
  ADD COLUMN home_service_area VARCHAR(255) NULL AFTER home_service_available,
  ADD COLUMN home_service_fee DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER home_service_area;

CREATE TABLE IF NOT EXISTS home_service_requests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  shop_id INT UNSIGNED NOT NULL,
  service_id INT UNSIGNED NULL,
  customer_id INT UNSIGNED NOT NULL,
  service_name VARCHAR(120) NOT NULL,
  service_price DECIMAL(10,2) NOT NULL,
  travel_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  requested_date DATE NOT NULL,
  requested_time TIME NOT NULL,
  home_address VARCHAR(255) NOT NULL,
  barangay VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  customer_note VARCHAR(1000) NULL,
  status ENUM('requested','accepted','declined','completed','cancelled') NOT NULL DEFAULT 'requested',
  response_note VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_home_requests_shop FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
  CONSTRAINT fk_home_requests_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
  CONSTRAINT fk_home_requests_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_home_requests_shop_status_date (shop_id, status, requested_date, requested_time),
  INDEX idx_home_requests_customer_created (customer_id, created_at)
) ENGINE=InnoDB;
