
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { readDetails } from "@/lib/emergency-details";
import { errorResponse } from "@/lib/errors";
import { saveDetails } from "@/lib/save-details";

export async function POST(request) {
  try {
    const { name, email, phone, password, details: input } =
      await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { message: "Please fill all required fields" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { message: "Password must contain at least 8 characters" },
        { status: 400 }
      );
    }

    const { details, message } = readDetails(input);

    if (!details) {
      return NextResponse.json({ message }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existing] = await db.execute(
      "SELECT id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { message: "Email already registered" },
        { status: 409 }
      );
    }

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 12);

    // Save the user and the details together, or neither
    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const [result] = await connection.execute(
        `INSERT INTO users
         (name, email, phone, password_hash)
         VALUES (?, ?, ?, ?)`,
        [
          name.trim(),
          normalizedEmail,
          phone || null,
          passwordHash,
        ]
      );

      await saveDetails(connection, result.insertId, details);
      await connection.commit();
    } catch (error) {
      await connection.rollback().catch(() => {});
      throw error;
    } finally {
      connection.release();
    }

    return NextResponse.json(
      { message: "Registration successful!" },
      { status: 201 }
    );

  } catch (error) {
    return errorResponse(error, "Could not create the account");
  }
}
