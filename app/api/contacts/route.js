
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readContact } from "@/lib/contact";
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

    const { contact, message } = readContact(await request.json());

    if (!contact) {
      return NextResponse.json({ message }, { status: 400 });
    }

    await db.execute(
      `INSERT INTO emergency_contacts
       (user_id, contact_name, phone, relationship, email)
       VALUES (?, ?, ?, ?, ?)`,
      [
        user.id,
        contact.name,
        contact.phone,
        contact.relationship,
        contact.email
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
