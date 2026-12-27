import db from "@/lib/db";
import { DETAIL_LABELS, MEDICAL_DETAILS } from "@/lib/emergency-details";
import { getEmergencyType } from "@/lib/emergency-types";

// Finds the SOS behind an emailed link. The link opens for 24 hours, but the
// location is included only while it is still being shared.
export async function getIncident(token) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    return null;
  }

  const [rows] = await db.execute(
    `SELECT
      users.name,
      users.phone,
      TIMESTAMPDIFF(YEAR, extra.date_of_birth, CURDATE()) AS age,
      extra.gender,
      extra.address,
      extra.blood_group,
      extra.allergies,
      extra.medical_conditions,
      extra.medicines,
      extra.notes,
      sos_alerts.emergency_type,
      sos_alerts.created_at,
      TIMESTAMPDIFF(MINUTE, sos_alerts.created_at, NOW()) AS minutes_ago,
      sessions.latitude,
      sessions.longitude,
      sessions.updated_at,
      (sessions.status = 'ACTIVE' AND sessions.expires_at > NOW()) AS sharing
     FROM location_sessions AS sessions
     JOIN sos_alerts ON sos_alerts.location_session_id = sessions.id
     JOIN users ON users.id = sessions.user_id
     LEFT JOIN emergency_profiles AS extra ON extra.user_id = users.id
     WHERE sessions.share_token = ?
     AND sessions.created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
     LIMIT 1`,
    [token]
  );

  if (rows.length === 0) return null;

  const row = rows[0];
  const sharing = Boolean(row.sharing);

  const details = [
    ["Age", row.age === null ? null : String(row.age)],
    ...["gender", ...MEDICAL_DETAILS, "address"].map((field) => [
      DETAIL_LABELS[field],
      row[field],
    ]),
  ].filter(([, value]) => value);

  return {
    name: row.name,
    phone: row.phone,
    details,
    type: getEmergencyType(row.emergency_type),
    startedAt: row.created_at,
    minutesAgo: row.minutes_ago,
    location: sharing
      ? {
          latitude: Number(row.latitude),
          longitude: Number(row.longitude),
          updatedAt: row.updated_at,
          mapLink:
            `https://www.google.com/maps?q=${row.latitude},${row.longitude}`,
        }
      : null,
  };
}

// The part of an incident that is sent to the emergency contact's browser.
export function toPublicIncident(incident) {
  if (!incident) return null;

  const { name, phone, details, type, startedAt, location } = incident;

  return {
    name,
    phone,
    details,
    type: type.id,
    startedAt: new Date(startedAt).toISOString(),
    location: location && {
      ...location,
      updatedAt: new Date(location.updatedAt).toISOString(),
    },
  };
}
