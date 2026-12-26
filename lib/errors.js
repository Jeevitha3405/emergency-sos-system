import { NextResponse } from "next/server";

// [HTTP status, what went wrong, how to fix it]
// "Fix" and the raw technical text are shown only in development, because they
// can reveal server internals.
const DATABASE_ERRORS = {
  ECONNREFUSED: [503, "The database is not running or refused the connection.", "Start the MySQL service, then check DB_HOST in .env.local."],
  ENOTFOUND: [503, "The database server could not be found.", "Check DB_HOST in .env.local."],
  EAI_AGAIN: [503, "The database server could not be found.", "Check DB_HOST in .env.local and your network."],
  ETIMEDOUT: [503, "The database took too long to answer.", "Check that MySQL is running and DB_HOST is correct."],
  ECONNRESET: [503, "The database connection was interrupted.", "Try again. If it continues, restart MySQL."],
  PROTOCOL_CONNECTION_LOST: [503, "The database connection was lost.", "Try again. If it continues, restart MySQL."],
  ER_CON_COUNT_ERROR: [503, "The database has too many connections.", "Close other programs using MySQL, or restart it."],
  ER_ACCESS_DENIED_ERROR: [500, "The database rejected the app's username or password.", "Check DB_USER and DB_PASSWORD in .env.local."],
  ER_DBACCESS_DENIED_ERROR: [500, "The database user may not open this database.", "Give DB_USER access to DB_NAME in MySQL."],
  PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED: [500, "The database needs a secure connection to sign in.", "Connect to a remote MySQL server over TLS (the ssl option in lib/db.js)."],
  HANDSHAKE_SSL_ERROR: [500, "The database's security certificate could not be trusted.", "Put the server's CA certificate in DB_SSL_CA in .env.local."],
  ER_TOO_MANY_USER_CONNECTIONS: [503, "The database has too many open connections. Try again in a moment.", "Close other programs using this database, or lower connectionLimit in lib/db.js."],
  ER_BAD_DB_ERROR: [500, "The database does not exist.", "Create it in MySQL, or check DB_NAME in .env.local."],
  ER_NO_SUCH_TABLE: [500, "A database table is missing.", "Create the missing table named below."],
  ER_BAD_FIELD_ERROR: [500, "A database column is missing.", "Run the SQL files in the db folder."],
  ER_PARSE_ERROR: [500, "The database could not understand a query.", "Check the SQL in the file named in the server log."],
  ER_DUP_ENTRY: [409, "This record already exists.", "Use a different value."],
  ER_DATA_TOO_LONG: [400, "One of the values is too long.", "Shorten the field named below."],
  ER_BAD_NULL_ERROR: [400, "A required value is missing.", "Fill in the field named below."],
  ER_NO_REFERENCED_ROW_2: [401, "Your account no longer exists.", "Log out and register again."],
  ER_LOCK_WAIT_TIMEOUT: [503, "The database is busy.", "Try again in a moment."],
  ER_LOCK_DEADLOCK: [503, "The database is busy.", "Try again in a moment."],
};

const EMAIL_ERRORS = {
  EAUTH: "Gmail rejected the sender's login. Check GMAIL_USER and GMAIL_APP_PASSWORD.",
  EENVELOPE: "Gmail rejected this email address.",
  EDNS: "Gmail could not be found. Check the internet connection.",
  ESOCKET: "Could not connect to Gmail. Check the internet connection.",
  ECONNECTION: "Could not connect to Gmail. Check the internet connection.",
  ETIMEDOUT: "Gmail took too long to answer.",
};

const GEMINI_ERRORS = {
  400: "Gemini rejected the request.",
  401: "Gemini rejected the API key.",
  403: "Gemini does not allow this API key.",
  404: "The Gemini model was not found.",
  429: "The Gemini usage limit has been reached. Please wait and try again.",
  500: "Gemini had an internal problem. Please try again.",
  503: "Gemini is busy. Please try again in a moment.",
};

const isDevelopment = () => process.env.NODE_ENV === "development";

export class GeminiError extends Error {
  constructor(status, detail) {
    super(`Gemini returned ${status}: ${detail}`);
    // Google answers 400, not 401, when the key itself is wrong.
    this.status = /api key not valid/i.test(detail) ? 401 : status;
  }
}

function describe(error) {
  const code = error.code || error.cause?.code;

  if (DATABASE_ERRORS[code]) return [...DATABASE_ERRORS[code], code];

  if (error.sqlState || String(code).startsWith("ER_")) {
    return [500, "The database reported a problem.", "See the technical detail below.", code];
  }

  if (error instanceof SyntaxError) {
    return [400, "The request was not valid.", "Refresh the page and try again.", "INVALID_REQUEST"];
  }

  return [500, "The server had an unexpected problem.", "See the technical detail below and the server log.", code || error.name];
}

// Logs an error and builds the answer for it. `action` says what failed, for
// example "Could not load contacts". Use `isPublic` for pages without login.
export function errorResponse(error, action, { isPublic = false } = {}) {
  console.error(`${action}:`, error);

  const [status, reason, fix, code] = describe(error);
  const parts = [`${action}. ${reason} (Error code: ${code})`];

  if (isDevelopment() && !isPublic) {
    parts.push(`How to fix: ${fix}`);
    const detail = error.sqlMessage || error.message;
    if (detail) parts.push(`Technical detail: ${detail}`);
  }

  return NextResponse.json({ message: parts.join("\n"), code }, { status });
}

export function describeEmailError(error) {
  const reason = EMAIL_ERRORS[error.code];
  return reason ? `${reason} (${error.code})` : error.message;
}

export function describeGeminiError(error) {
  if (error instanceof GeminiError) {
    const reason = GEMINI_ERRORS[error.status] || "Gemini had a problem.";
    return `${reason} (Error code: ${error.status})`;
  }
  if (error.name === "TimeoutError") {
    return "Gemini took too long to answer. Please try again. (Error code: TIMEOUT)";
  }
  if (error.message === "fetch failed") {
    return "The server could not reach Gemini. Check its internet connection. (Error code: NETWORK)";
  }
  if (/is missing$/.test(error.message)) {
    return "The guide is not set up on the server. (Error code: NOT_CONFIGURED)";
  }
  return "Gemini gave an answer that could not be used. Please try again. (Error code: BAD_ANSWER)";
}
