
import { NextResponse } from "next/server";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readContact } from "@/lib/contact";
import { errorResponse } from "@/lib/errors";

export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Login required" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!/^[1-9]\d*$/.test(id)) {
      return NextResponse.json(
        { message: "Invalid contact ID" },
        { status: 400 }
      );
    }

    const [result] = await db.execute(
      `DELETE FROM emergency_contacts
       WHERE id = ? AND user_id = ?`,
      [id, user.id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Contact not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Contact deleted successfully",
    });

  } catch (error) {
    return errorResponse(error, "Could not delete the contact");
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Login required" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!/^[1-9]\d*$/.test(id)) {
      return NextResponse.json(
        { message: "Invalid contact ID" },
        { status: 400 }
      );
    }

    const { contact, message } = readContact(await request.json());

    if (!contact) {
      return NextResponse.json({ message }, { status: 400 });
    }

    const [result] = await db.execute(
      `UPDATE emergency_contacts
       SET contact_name = ?, phone = ?, relationship = ?, email = ?
       WHERE id = ? AND user_id = ?`,
      [
        contact.name,
        contact.phone,
        contact.relationship,
        contact.email,
        id,
        user.id
      ]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Contact not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Contact updated successfully",
    });

  } catch (error) {
    return errorResponse(error, "Could not update the contact");
  }
}
