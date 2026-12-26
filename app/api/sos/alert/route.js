
import { NextResponse } from "next/server";
import { randomBytes } from "crypto";

import { sendEmergencyEmail } from "@/lib/email";
import db from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getAppUrl } from "@/lib/app-url";
import { getEmergencyType } from "@/lib/emergency-types";

export const runtime = "nodejs";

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

    // 2. Get and validate GPS coordinates
    const { latitude, longitude, emergencyType } = await request.json();
    const type = getEmergencyType(emergencyType);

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
        { success: false, message: "Invalid GPS location" },
        { status: 400 }
      );
    }

    // 3. Check application URL
    const appUrl = await getAppUrl();

    if (!appUrl) {
      return NextResponse.json(
        { success: false, message: "Application URL is missing" },
        { status: 500 }
      );
    }

    // 4. Get emergency contacts including email
    const [contacts] = await db.execute(
      `SELECT id, contact_name, phone, email
       FROM emergency_contacts
       WHERE user_id = ?`,
      [user.id]
    );

    if (contacts.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Please add emergency contacts first"
        },
        { status: 400 }
      );
    }

    const [users] = await db.execute(
      "SELECT name FROM users WHERE id = ?",
      [user.id]
    );

    // 5. Generate secure location-sharing token
    const token = randomBytes(32).toString("hex");

    // 6. Save live location session
    const [session] = await db.execute(
      `INSERT INTO location_sessions
       (user_id, share_token, latitude, longitude,
        status, expires_at)
       VALUES (?, ?, ?, ?, 'ACTIVE',
        DATE_ADD(NOW(), INTERVAL 1 HOUR))`,
      [user.id, token, latitude, longitude]
    );

    // 7. Generate the contact help page and Google Maps links
    const incidentLink =
      `${appUrl}/respond/${token}`;

    const mapUrl =
      `https://www.google.com/maps?q=${latitude},${longitude}`;

    // 8. Record SOS incident
    const [incident] = await db.execute(
      `INSERT INTO sos_alerts
       (user_id, latitude, longitude, status,
        emergency_type, location_session_id)
       VALUES (?, ?, ?, 'ACTIVE', ?, ?)`,
      [user.id, latitude, longitude, type.id, session.insertId]
    );

    const incidentId = incident.insertId;
    const sessionId = session.insertId;

    // 9. Prepare emergency email notifications
    const emailResults = await Promise.all(
      contacts.map(async (contact) => {
        try {
          if (!contact.email) {
            throw new Error(
              "Emergency contact email is missing"
            );
          }
          const result = await sendEmergencyEmail({
            to: contact.email,
            userName: users[0]?.name,
            emergencyLabel: type.label,
            helpUrl: incidentLink
          });

          return {
            contactId: contact.id,
            contactName: contact.contact_name,
            email: contact.email,
            success: true,
            provider: "Gmail SMTP",
            messageId: result.messageId,
            deliveryStatus: "ACCEPTED",
            error: null
          };

        } catch (error) {
          console.error(
            `Email failed for contact ${contact.id}:`,
            error.message
          );

          return {
            contactId: contact.id,
            contactName: contact.contact_name,
            email: contact.email || null,
            success: false,
            provider: "Gmail SMTP",
            messageId: null,
            deliveryStatus: "FAILED",
            error: error.message
          };
        }
      })
    );

    // 10. Calculate email results
    const emailsSent = emailResults.filter(
      (result) => result.success
    ).length;

    const emailsFailed = emailResults.length - emailsSent;

    // 11. Return API response
    return NextResponse.json(
      {
        success: emailsSent > 0,

        message:
          emailsSent > 0
            ? "SOS recorded and email notifications accepted"
            : "SOS recorded, but all email attempts failed",

        notificationMode: "EMAIL",

        incidentId,
        sessionId,

        shareUrl: incidentLink,
        mapUrl,

        totalContacts: contacts.length,
        emailsSent,
        emailsFailed,

        emailResults
      },
      {
        status:
          emailsSent === 0
            ? 502
            : emailsFailed > 0
              ? 207
              : 200
      }
    );

  } catch (error) {
    console.error("Emergency SOS API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "SOS processing failed",
        error:
          process.env.NODE_ENV === "development"
            ? error.message
            : "Internal server error"
      },
      { status: 500 }
    );
  }
}
