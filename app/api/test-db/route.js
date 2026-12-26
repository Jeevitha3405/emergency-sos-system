
import db from "@/lib/db";
import { errorResponse } from "@/lib/errors";

export async function GET() {
  try {
    const [rows] = await db.query(
      "SELECT NOW() AS database_time"
    );

    return Response.json({
      success: true,
      message: "MySQL connected successfully",
      data: rows,
    });

  } catch (error) {
    return errorResponse(error, "Database test failed", { isPublic: true });
  }
}
