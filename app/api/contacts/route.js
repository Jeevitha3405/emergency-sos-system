
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Login required" },
        { status: 401 }
      );
    }

    const [contacts] = await db.execute(
      `SELECT *
       FROM emergency_contacts
       WHERE user_id = ?
       ORDER BY id DESC`,
      [user.id]
    );

    return NextResponse.json({ contacts });

  } catch (error) {
    return errorResponse(error, "Could not load contacts");
  }
}

export async function POST(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Login required" },
        { status: 401 }
      );
    }

    const { contact_name, phone, relationship , email } = await request.json();
    if (
      typeof contact_name !== "string" ||
      !contact_name.trim() ||
      typeof phone !== "string" ||
      !phone.trim()
    ) {
      return NextResponse.json(
        { message: "Name and phone are required" },
        { status: 400 }
      );
    }

    if (typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { message: "An email address is required, because SOS alerts are sent by email" },
        { status: 400 }
      );
    }

    if (contact_name.trim().length > 100 ||
        phone.trim().length > 20) {
      return NextResponse.json(
        { message: "Contact details are too long" },
        { status: 400 }
      );
    }

    await db.execute(
      `INSERT INTO emergency_contacts
       (user_id, contact_name, phone, relationship, email)
       VALUES (?, ?, ?, ?, ?)`,
      [
        user.id,
        contact_name.trim(),
        phone.trim(),
        typeof relationship === "string"
          ? relationship.trim().slice(0, 50)
          : null,
        email.trim()
      ]
    );

    return NextResponse.json(
      { message: "Emergency contact added successfully" },
      { status: 201 }
    );

  } catch (error) {
    return errorResponse(error, "Could not add the contact");
  }
}
