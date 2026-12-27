// Saves the emergency details of a user. `connection` may be the pool, or one
// connection when this is part of a transaction.
export async function saveDetails(connection, userId, details) {
  const fields = Object.keys(details);

  await connection.execute(
    `INSERT INTO emergency_profiles (user_id, ${fields.join(", ")})
     VALUES (?, ${fields.map(() => "?").join(", ")})
     ON DUPLICATE KEY UPDATE
       ${fields.map((field) => `${field} = VALUES(${field})`).join(", ")}`,
    [userId, ...Object.values(details)]
  );
}
