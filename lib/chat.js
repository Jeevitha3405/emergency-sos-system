import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { describeGeminiError } from "@/lib/errors";
import { askGemini } from "@/lib/gemini";
import { createRateLimiter } from "@/lib/rate-limit";

// Long enough that the guide does not forget, and repeat, what was said.
const MAX_HISTORY = 20;
const MAX_MESSAGE_LENGTH = 500;
const MAX_CALL_NOTES = 4000;

const isRateLimited = createRateLimiter({
  windowMs: 60 * 1000,
  perClient: 15,
  overall: 100,
});

// The prefix keeps chat tokens from ever being valid as login tokens.
function getSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing");
  }

  return new TextEncoder().encode(`chat:${process.env.JWT_SECRET}`);
}

function reject(message, status = 400, extra = {}) {
  return NextResponse.json({ message, ...extra }, { status });
}

// What was said in a voice call since the last typed message.
export function readCallNotes(body) {
  return typeof body?.callNotes === "string"
    ? body.callNotes.slice(-MAX_CALL_NOTES)
    : "";
}

// Earlier typed messages, so that a voice call can continue from them.
export async function readChatHistory(state, chatId) {
  if (!state) return [];

  try {
    const { payload } = await jwtVerify(String(state), getSecret(), {
      audience: chatId,
    });
    return payload.history;
  } catch {
    return [];
  }
}

// Runs one turn of a chat. The conversation is kept in a signed `state`, so the
// browser cannot change what was said before. `chatId` ties it to one chat.
//
// With `starters` the user can only press buttons: the browser sends the number
// of the button and free text is never accepted. Without it, the user types.
export async function answerChat(request, { chatId, instruction, starters }) {
  try {
    const body = await request.json().catch(() => null);
    const state = body?.state;

    let history = [];
    let options = starters;

    if (state) {
      try {
        const { payload } = await jwtVerify(String(state), getSecret(), {
          audience: chatId,
        });
        history = payload.history;
        options = payload.options;
      } catch {
        return reject("This chat has expired. Please start over.", 400, {
          expired: true,
        });
      }
    }

    let question;

    if (starters) {
      question = Number.isInteger(body?.choice)
        ? options[body.choice]
        : undefined;

      if (!question) return reject("Please choose one of the options");
    } else {
      question =
        typeof body?.message === "string" ? body.message.trim() : "";

      if (!question) return reject("Please type a message");

      if (question.length > MAX_MESSAGE_LENGTH) {
        return reject("Please send a shorter message");
      }

      const callNotes = readCallNotes(body);

      if (callNotes) {
        question =
          `[Voice call just before this message]\n` +
          `${callNotes}\n` +
          `[Typed message]\n${question}`;
      }
    }

    if (isRateLimited(request)) {
      return reject("Too many messages. Please wait a minute.", 429);
    }

    const answer = await askGemini(instruction, history, question, {
      withOptions: Boolean(starters),
    });

    const nextState = await new SignJWT({
      history: [...history, { q: question, a: answer.reply }].slice(
        -MAX_HISTORY
      ),
      options: answer.options,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setAudience(chatId)
      .setIssuedAt()
      .setExpirationTime("6h")
      .sign(getSecret());

    return NextResponse.json({ ...answer, state: nextState });

  } catch (error) {
    console.error("Chat error:", error.message);
    return reject(describeGeminiError(error), 502);
  }
}
