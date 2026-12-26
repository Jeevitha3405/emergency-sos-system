
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request) {
  try {
    // 1. Verify logged-in user
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please login first" },
        { status: 401 }
      );
    }

    // 2. Receive GPS coordinates
    const body = await request.json();

    const { latitude, longitude } = body;

    // 3. Validate GPS coordinates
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
        {
          success: false,
          message: "Invalid GPS location"
        },
        { status: 400 }
      );
    }

    // 4. Save incident in MySQL
    const [result] = await db.execute(
      `INSERT INTO sos_alerts
       (user_id, latitude, longitude, status)
       VALUES (?, ?, ?, ?)`,
      [
        user.id,
        latitude,
        longitude,
        "ACTIVE"
      ]
    );

    // 5. Return incident details
    return NextResponse.json(
      {
        success: true,
        message: "Emergency incident recorded successfully",

        incident: {
          id: result.insertId,
          userId: user.id,
          latitude,
          longitude,
          status: "ACTIVE",
          createdAt: new Date().toISOString(),

          mapLink:
            `https://www.google.com/maps?q=${latitude},${longitude}`
        }
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("SOS Backend Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to record emergency incident"
      },
      { status: 500 }
    );
  }
}
