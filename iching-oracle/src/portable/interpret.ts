import { parseInterpretInput } from "@/lib/interpret-input-schema";
import { interpretLocally } from "@/lib/interpret.local";
import { attachInterpretExtras } from "@/lib/interpret-extras";

// Same text, section order, hexagram facts and method-specific rules as the web app.
export async function interpretReading({ data }: { data: unknown }) {
  const input = parseInterpretInput(data);
  return attachInterpretExtras(input, { ...interpretLocally(input), aiFollowUpEnabled: false });
}

export async function followUpChat(): Promise<never> {
  throw new Error("深入追问需要连接网页版。");
}
export const zhipuTestGenerate = followUpChat;
