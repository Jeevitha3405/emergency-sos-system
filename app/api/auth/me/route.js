
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import db from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Not authenticated" },
        { status: 401 }
      );
    }

    const [rows] = await db.execute(
      "SELECT id, name, email, phone FROM users WHERE id = ?",
      [user.id]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      user: rows[0],
    });

  } catch (error) {
    console.error("Authentication check error:", error);

    return NextResponse.json(
      { message: "Authentication check failed" },
      { status: 500 }
    );
  }
}
