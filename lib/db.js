
import mysql from "mysql2/promise";

import { getDatabaseCertificates } from "@/lib/db-certificates";

// The remote server allows 5 connections in total, so use few, close idle ones,
// and keep one pool when the code reloads during development.
const pool = globalThis.sosDatabasePool ?? mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  // Require an encrypted connection
  ssl: {
    minVersion: "TLSv1.2",
    rejectUnauthorized: true,
    ca: getDatabaseCertificates(),
  },

  waitForConnections: true,
  connectionLimit: 2,
  maxIdle: 1,
  idleTimeout: 10000,
  queueLimit: 0,
});

if (process.env.NODE_ENV !== "production") {
  globalThis.sosDatabasePool = pool;
}

export default pool;
