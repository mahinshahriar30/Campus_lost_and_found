-- Campus Lost & Found Board - normalized MySQL schema (3NF)
-- Works on local MySQL, TiDB Serverless, Aiven and FreeSQLDatabase.
-- Create/select the database first, then run this file (or `npm run db:init`).

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  student_id    VARCHAR(30)  NOT NULL,
  contact_info  VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_student_id (student_id)
);

CREATE TABLE IF NOT EXISTS items (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  title       VARCHAR(150) NOT NULL,
  category    ENUM('Electronics','Documents','Accessories','Books','Others') NOT NULL DEFAULT 'Others',
  type        ENUM('Lost','Found') NOT NULL,
  description TEXT         NOT NULL,
  location    VARCHAR(200) NOT NULL,
  item_date   DATE         NOT NULL,
  image_url   VARCHAR(500) NULL,
  status      ENUM('Unclaimed','Resolved') NOT NULL DEFAULT 'Unclaimed',
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_items_user (user_id),
  KEY idx_items_type (type),
  KEY idx_items_category (category),
  KEY idx_items_status (status),
  KEY idx_items_created (created_at),
  CONSTRAINT fk_items_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS claims (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  item_id     INT UNSIGNED NOT NULL,
  claimant_id INT UNSIGNED NOT NULL,
  message     TEXT         NOT NULL,
  status      ENUM('Pending','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_claim_once (item_id, claimant_id),
  KEY idx_claims_claimant (claimant_id),
  KEY idx_claims_status (status),
  CONSTRAINT fk_claims_item     FOREIGN KEY (item_id)     REFERENCES items (id) ON DELETE CASCADE,
  CONSTRAINT fk_claims_claimant FOREIGN KEY (claimant_id) REFERENCES users (id) ON DELETE CASCADE
);
