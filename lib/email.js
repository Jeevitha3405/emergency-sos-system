
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`
  );
}

export async function sendEmergencyEmail({
  to,
  userName,
  emergencyLabel,
  helpUrl,
}) {
  if (!process.env.GMAIL_USER ||
      !process.env.GMAIL_APP_PASSWORD) {
    throw new Error("Gmail credentials are missing");
  }

  if (!to || !to.includes("@")) {
    throw new Error("Invalid emergency contact email");
  }

  if (!helpUrl) {
    throw new Error("Help page URL is missing");
  }

  const name = userName || "Someone who trusts you";
  const subject = `EMERGENCY: ${name} needs help`;

  const text = `
${name} pressed the SOS button.
Type of emergency: ${emergencyLabel}

Open this page to see their live location and get step-by-step guidance:
${helpUrl}

If someone is in immediate danger, call 112 (India).
This app has not contacted the police or an ambulance.

Emergency SOS
  `.trim();

  const html = `
    <div style="font-family:Arial,sans-serif;
                max-width:560px;margin:auto;
                padding:24px;color:#18222f;
                border:1px solid #d9dfe7;
                border-radius:12px;">

      <h2 style="margin:0 0 16px;color:#a01520;">
        ${escapeHtml(name)} needs help
      </h2>

      <p>They pressed the SOS button.</p>

      <p>
        Type of emergency:
        <strong>${escapeHtml(emergencyLabel)}</strong>
      </p>

      <p style="margin:24px 0;">
        <a href="${escapeHtml(helpUrl)}"
           style="display:inline-block;
                  background:#a01520;
                  color:#ffffff;padding:14px 22px;
                  text-decoration:none;font-weight:bold;
                  border-radius:8px;">
          See location and how to help
        </a>
      </p>

      <p>
        If someone is in immediate danger,
        call <a href="tel:112">112</a> (India).
        This app has not contacted the police or an ambulance.
      </p>

      <p style="margin-top:24px;color:#566374;font-size:13px;">
        Emergency SOS. Do not forward this email: anyone with the
        link can see their location.
      </p>
    </div>
  `;

  const info = await transporter.sendMail({
    from: `"Emergency SOS" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });

  return {
    success: true,
    messageId: info.messageId,
    status: "ACCEPTED",
  };
}
