import { NextResponse } from "next/server";
import { answerChat } from "@/lib/chat";
import { getResponderInstruction } from "@/lib/chat-instructions";
import { getIncident, toPublicIncident } from "@/lib/incident";

// Public: whoever holds the emailed link can open it, like /track.
async function withIncident(params, action) {
  try {
    const { token } = await params;
    const incident = await getIncident(token);

    if (!incident) {
      return NextResponse.json(
        { message: "This emergency link is invalid or has expired" },
        { status: 404 }
      );
    }

    return await action(incident, token);

  } catch (error) {
    console.error("SOS Respond Error:", error);

    return NextResponse.json(
      { message: "Unable to load this emergency" },
      { status: 500 }
    );
  }
}

export async function GET(request, { params }) {
  return withIncident(params, (incident) =>
    NextResponse.json({ incident: toPublicIncident(incident) })
  );
}

export async function POST(request, { params }) {
  return withIncident(params, (incident, token) =>
    answerChat(request, {
      chatId: `respond:${token}`,
      instruction: getResponderInstruction(incident),
    })
  );
}
