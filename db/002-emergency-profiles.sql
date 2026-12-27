-- Details that help in an emergency. Every field is optional.
-- Run once on any database that does not have this table yet.
CREATE TABLE emergency_profiles (
  user_id INT NOT NULL PRIMARY KEY,
  date_of_birth DATE NULL,
  gender VARCHAR(20) NULL,
  address VARCHAR(300) NULL,
  blood_group VARCHAR(5) NULL,
  allergies VARCHAR(500) NULL,
  medical_conditions VARCHAR(500) NULL,
  medicines VARCHAR(500) NULL,
  notes VARCHAR(500) NULL,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) DEFAULT CHARSET = utf8mb4;
