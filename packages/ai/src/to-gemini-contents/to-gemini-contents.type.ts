/** A part of a Gemini `Content`. */
export type GeminiPartType = Record<string, unknown>;

/** One turn as Gemini takes it. */
export type GeminiContentType = {
    /** Who wrote the content. */
    role: "user" | "model";
    /** The parts of the content. */
    parts: GeminiPartType[];
    [field: string]: unknown;
};

/** The parts of a `generateContent` request that hold the chat. */
export type GeminiRequestType = {
    /** The system text, absent when the list has none. */
    systemInstruction?: { parts: GeminiPartType[] };
    /** The chat, without the system text. */
    contents: GeminiContentType[];
};
