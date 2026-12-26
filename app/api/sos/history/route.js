
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";

export async function GET() {
  try {
    // Verify user
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Login required" },
        { status: 401 }
      );
    }

    // Retrieve only this user's incidents
    const [alerts] = await db.execute(
      `SELECT
        id,
        latitude,
        longitude,
        status,
        emergency_type,
        created_at
       FROM sos_alerts
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [user.id]
    );

    return NextResponse.json({
      success: true,
      total: alerts.length,
      alerts
    });

  } catch (error) {
    return errorResponse(error, "Could not load the incident history");
  }
}
