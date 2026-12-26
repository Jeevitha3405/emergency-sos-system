
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Login required" },
        { status: 401 }
      );
    }

    const {
      sessionId,
      latitude,
      longitude
    } = await request.json();

    if (
      !Number.isSafeInteger(sessionId) ||
      sessionId <= 0 ||
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return NextResponse.json(
        { message: "Invalid location data" },
        { status: 400 }
      );
    }

    const [result] = await db.execute(
      `UPDATE location_sessions
       SET latitude = ?, longitude = ?, updated_at = NOW()
       WHERE id = ?
       AND user_id = ?
       AND status = 'ACTIVE'
       AND expires_at > NOW()`,
      [latitude, longitude, sessionId, user.id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Session expired or stopped" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Location updated successfully",
      latitude,
      longitude
    });

  } catch (error) {
    console.error("Location Update Error:", error);

    return NextResponse.json(
      { message: "Unable to update location" },
      { status: 500 }
    );
  }
}
