
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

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
    console.error(error);

    return NextResponse.json(
      { message: "Could not load contacts" },
      { status: 500 }
    );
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
    console.error(error);

    return NextResponse.json(
      { message: "Unable to add contact" },
      { status: 500 }
    );
  }
}
