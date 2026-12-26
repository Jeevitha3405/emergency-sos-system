
import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(request, { params }) {
  try {
    const { token } = await params;

    if (
      typeof token !== "string" ||
      !/^[a-f0-9]{64}$/.test(token)
    ) {
      return NextResponse.json(
        { message: "Invalid sharing link" },
        { status: 400 }
      );
    }

    const [rows] = await db.execute(
      `SELECT
        id,
        latitude,
        longitude,
        status,
        updated_at,
        expires_at
       FROM location_sessions
       WHERE share_token = ?
       AND status = 'ACTIVE'
       AND expires_at > NOW()
       LIMIT 1`,
      [token]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { message: "Location sharing has stopped or expired" },
        { status: 404 }
      );
    }

    const location = rows[0];

    return NextResponse.json({
      success: true,
      location: {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        updatedAt: location.updated_at,
        expiresAt: location.expires_at,
        mapLink:
          `https://www.google.com/maps?q=${location.latitude},${location.longitude}`
      }
    });

  } catch (error) {
    console.error("Public Location Error:", error);

    return NextResponse.json(
      { message: "Unable to retrieve location" },
      { status: 500 }
    );
  }
}
