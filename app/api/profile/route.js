
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readDetails } from "@/lib/emergency-details";
import { errorResponse } from "@/lib/errors";
import { saveDetails } from "@/lib/save-details";

async function loadProfile(userId) {
  const [rows] = await db.execute(
    `SELECT
      users.id, users.name, users.email, users.phone, users.created_at,
      DATE_FORMAT(extra.date_of_birth, '%Y-%m-%d') AS date_of_birth,
      extra.gender, extra.address, extra.blood_group, extra.allergies,
      extra.medical_conditions, extra.medicines, extra.notes
     FROM users
     LEFT JOIN emergency_profiles AS extra ON extra.user_id = users.id
     WHERE users.id = ?`,
    [userId]
  );

  if (rows.length === 0) return null;

  const { id, name, email, phone, created_at, ...details } = rows[0];
  return { id, name, email, phone, created_at, details };
}

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please login first" },
        { status: 401 }
      );
    }

    const profile = await loadProfile(user.id);

    if (!profile) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: profile,
    });

  } catch (error) {
    return errorResponse(error, "Could not load the profile");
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

    const { details, message } = readDetails(body.details);

    if (!details) {
      return NextResponse.json({ message }, { status: 400 });
    }

    await db.execute(
      "UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?",
      [name, normalizedEmail, phone || null, user.id]
    );

    // A request without details leaves the saved ones as they are.
    if (body.details) await saveDetails(db, user.id, details);

    const profile = await loadProfile(user.id);

    if (!profile) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: profile,
    });

  } catch (error) {
    // The unique index on users.email rejects an address already in use.
    if (error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { message: "That email is already registered" },
        { status: 409 }
      );
    }

    return errorResponse(error, "Could not update the profile");
  }
}
