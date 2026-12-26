import { GeminiError } from "@/lib/errors";

const TOKEN_URL =
  "https://generativelanguage.googleapis.com/v1beta/auth_tokens";
const MAX_CALL_MS = 30 * 60 * 1000;
const START_WITHIN_MS = 60 * 1000;

// The browser talks to Gemini directly, but only with this short-lived pass.
// The instruction is locked into it, so the browser cannot change the rules.
export async function createVoiceToken(instruction) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const model = `models/${process.env.GEMINI_VOICE_MODEL || "gemini-live-1"}`;
  const now = Date.now();

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      uses: 1,
      expireTime: new Date(now + MAX_CALL_MS).toISOString(),
      newSessionExpireTime: new Date(now + START_WITHIN_MS).toISOString(),
      bidiGenerateContentSetup: {
        model,
        generationConfig: { responseModalities: ["AUDIO"] },
        systemInstruction: { parts: [{ text: instruction }] },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        contextWindowCompression: { slidingWindow: {} },
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new GeminiError(response.status, detail);
  }

  return { token: (await response.json()).name, model };
}
