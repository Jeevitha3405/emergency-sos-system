import { NextResponse } from "next/server";
import { readCallNotes, readChatHistory } from "@/lib/chat";
import { describeGeminiError, errorResponse } from "@/lib/errors";
import { getVoiceInstruction } from "@/lib/chat-instructions";
import { createVoiceToken } from "@/lib/gemini-voice";
import { getIncident } from "@/lib/incident";
import { createRateLimiter } from "@/lib/rate-limit";

const isRateLimited = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  perClient: 10,
  overall: 40,
});

// Gives the browser a one-use pass for a voice call with the guide.
export async function POST(request, { params }) {
  const { token } = await params;
  let incident;

  try {
    incident = await getIncident(token);
  } catch (error) {
    return errorResponse(error, "Could not start voice", { isPublic: true });
  }

  try {
    if (!incident) {
      return NextResponse.json(
        { message: "This emergency link is invalid or has expired" },
        { status: 404 }
      );
    }

    if (isRateLimited(request)) {
      return NextResponse.json(
        { message: "Too many calls. Please wait a few minutes or type." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const history = await readChatHistory(body?.state, `respond:${token}`);

    return NextResponse.json(
      await createVoiceToken(
        getVoiceInstruction(incident, history, readCallNotes(body))
      )
    );

  } catch (error) {
    console.error("Voice error:", error.message);

    return NextResponse.json(
      { message: `${describeGeminiError(error)} You can still type.` },
      { status: 502 }
    );
  }
}
