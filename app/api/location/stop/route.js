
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

    const { sessionId } = await request.json();

    if (
      !Number.isSafeInteger(sessionId) ||
      sessionId <= 0
    ) {
      return NextResponse.json(
        { message: "Invalid session ID" },
        { status: 400 }
      );
    }

    const [result] = await db.execute(
      `UPDATE location_sessions
       SET status = 'STOPPED'
       WHERE id = ?
       AND user_id = ?
       AND status = 'ACTIVE'`,
      [sessionId, user.id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Active session not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Location sharing stopped"
    });

  } catch (error) {
    console.error("Location Stop Error:", error);

    return NextResponse.json(
      { message: "Unable to stop sharing" },
      { status: 500 }
    );
  }
}
