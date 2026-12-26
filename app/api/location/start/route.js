
import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const { latitude, longitude } = await request.json();

    if (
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
        { message: "Invalid GPS coordinates" },
        { status: 400 }
      );
    }

    // Generate a secure, unpredictable sharing token
    const token = randomBytes(32).toString("hex");

    // Create a session that expires after one hour
    const [result] = await db.execute(
      `INSERT INTO location_sessions
       (user_id, share_token, latitude, longitude, status, expires_at)
       VALUES (?, ?, ?, ?, 'ACTIVE',
       DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
      [user.id, token, latitude, longitude]
    );

    return NextResponse.json(
      {
        success: true,
        message: "Location sharing started",
        sessionId: result.insertId,
        shareUrl: `/track/${token}`,
        expiresIn: "1 hour"
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Location Start Error:", error);

    return NextResponse.json(
      { message: "Unable to start location sharing" },
      { status: 500 }
    );
  }
}
