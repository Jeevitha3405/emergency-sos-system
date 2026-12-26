import { answerChat } from "@/lib/chat";
import { STARTER_OPTIONS } from "@/lib/chat-options";
import { APP_HELP_INSTRUCTION } from "@/lib/chat-instructions";

export async function POST(request) {
  return answerChat(request, {
    chatId: "app-help",
    starters: STARTER_OPTIONS,
    instruction: APP_HELP_INSTRUCTION,
  });
}
