
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const [rows] = await db.execute(
      `SELECT id, name, email, phone, created_at
       FROM users WHERE id = ?`,
      [user.id]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: rows[0],
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { message: "Unable to load profile" },
      { status: 500 }
    );
  }
}


export async function PATCH(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);

    const [name, email, phone] = [body?.name, body?.email, body?.phone].map(
      (value) => (typeof value === "string" ? value.trim() : "")
    );
    const normalizedEmail = email.toLowerCase();

    if (!name || !normalizedEmail) {
      return NextResponse.json(
        { message: "Name and email are required" },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json(
        { message: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    if (
      name.length > 100 ||
      normalizedEmail.length > 150 ||
      phone.length > 20
    ) {
      return NextResponse.json(
        { message: "Profile details are too long" },
        { status: 400 }
      );
    }

    await db.execute(
      "UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?",
      [name, normalizedEmail, phone || null, user.id]
    );

    const [rows] = await db.execute(
      `SELECT id, name, email, phone, created_at
       FROM users WHERE id = ?`,
      [user.id]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: rows[0],
    });

  } catch (error) {
    // The unique index on users.email rejects an address already in use.
    if (error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { message: "That email is already registered" },
        { status: 409 }
      );
    }

    console.error(error);

    return NextResponse.json(
      { message: "Unable to update profile" },
      { status: 500 }
    );
  }
}
