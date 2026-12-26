
import mysql from "mysql2/promise";

// MySQL 8 asks for a full sign-in after it restarts, which needs its public key.
// Accepting that key is safe only when the database is on this same computer.
const isLocalDatabase = ["localhost", "127.0.0.1", "::1"].includes(
  process.env.DB_HOST
);

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  allowPublicKeyRetrieval: isLocalDatabase,
});

export default pool;
