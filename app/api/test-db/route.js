
import db from "@/lib/db";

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
    console.error(error);

    return Response.json({
      success: false,
      message: "Database connection failed",
    }, { status: 500 });
  }
}
