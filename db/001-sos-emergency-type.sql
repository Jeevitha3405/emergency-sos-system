-- Adds the emergency type to each SOS and links it to its location session.
-- Run once on any database that does not have these columns yet.
ALTER TABLE sos_alerts
  ADD COLUMN emergency_type VARCHAR(30) NULL,
  ADD COLUMN location_session_id INT NULL,
  ADD INDEX location_session_id (location_session_id);
