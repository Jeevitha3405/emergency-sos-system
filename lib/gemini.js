import { GeminiError } from "@/lib/errors";

const API_URL =
  "https://generativelanguage.googleapis.com/v1beta/interactions";

const FALLBACK_MODEL = "gemini-3.1-flash-lite";

const REPLY_SCHEMA = {
  type: "object",
  properties: { reply: { type: "string" } },
  required: ["reply"],
};

const REPLY_WITH_OPTIONS_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    options: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
    },
  },
  required: ["reply", "options"],
};

// Google sometimes answers 503 when a model is busy, so retry once and then
// try an older model before giving up. A model that has reached its limit per
// minute (429) will not recover in time, so go to the other model at once.
async function callGemini(apiKey, body) {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const attempts = [model, model, FALLBACK_MODEL];
  const signal = AbortSignal.timeout(20000);
  let failure;

  for (const [index, name] of attempts.entries()) {
    if (failure?.status === 429) {
      if (name === model) continue;
    } else if (index > 0) {
      await new Promise((resolve) => setTimeout(resolve, 500 * index));
    }

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
        "Api-Revision": "2026-05-20",
      },
      body: JSON.stringify({ model: name, ...body }),
      signal,
    });

    if (response.ok) return response;

    const detail = (await response.text()).slice(0, 300);
    failure = new GeminiError(response.status, detail);

    if (response.status < 500 && response.status !== 429) break;
  }

  throw failure;
}

// A short list of what the guide has already asked and said. Without it, the
// smaller models keep coming back to the same points.
function listCovered(history) {
  const replies = history.map((turn) => turn.a);
  const questions = replies.flatMap(
    (reply) => reply.match(/[^.!?\n।]+\?/g) || []
  );
  const notes = [];

  if (questions.length > 0) {
    notes.push(
      "Questions you already asked. Do not ask them again, even if they were " +
        `not answered: ${JSON.stringify(questions.map((q) => q.trim()))}`
    );
  }
  if (replies.some((reply) => reply.includes("112"))) {
    notes.push(
      "You already mentioned 112. Mention it now only if the latest message " +
        "has a new danger sign, or asks about it."
    );
  }
  if (replies.some((reply) => /\bdetails\b/i.test(reply))) {
    notes.push("You already mentioned the saved details. Do not mention them.");
  }

  return notes.join("\n");
}

// With `withOptions`, Gemini also suggests the next buttons to show.
export async function askGemini(
  instruction,
  history,
  question,
  { withOptions = false } = {}
) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const transcript = history
    .map(
      (turn) =>
        `User: ${JSON.stringify(turn.q)}\n` +
        `Assistant: ${JSON.stringify(turn.a)}`
    )
    .join("\n");

  const covered = withOptions ? "" : listCovered(history);

  const response = await callGemini(apiKey, {
    store: false,
    system_instruction: instruction,
    input:
      `Conversation so far:\n${transcript || "(none)"}\n\n` +
      (covered && `${covered}\n\n`) +
      `The user now says: ${JSON.stringify(question)}`,
    generation_config: {
      thinking_level: "minimal",
      max_output_tokens: 1000,
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: withOptions ? REPLY_WITH_OPTIONS_SCHEMA : REPLY_SCHEMA,
    },
  });

  const data = await response.json();
  const output = data.steps?.findLast(
    (step) => step.type === "model_output"
  );
  const text = (output?.content || [])
    .map((part) => part.text || "")
    .join("");

  const result = JSON.parse(text);

  if (typeof result.reply !== "string" || !result.reply.trim()) {
    throw new Error("Gemini returned an unusable answer");
  }

  const reply = result.reply.trim().slice(0, 1500);

  if (!withOptions) return { reply };

  const asked = new Set(
    [...history.map((turn) => turn.q), question].map((q) =>
      q.toLowerCase()
    )
  );

  const options = Array.isArray(result.options)
    ? [...new Set(
        result.options
          .filter((option) => typeof option === "string")
          .map((option) => option.trim())
      )]
        .filter(
          (option) =>
            option &&
            option.length <= 80 &&
            !asked.has(option.toLowerCase())
        )
        .slice(0, 3)
    : [];

  if (options.length === 0) {
    throw new Error("Gemini returned no usable options");
  }

  return { reply, options };
}
