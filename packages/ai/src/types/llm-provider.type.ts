/**
 * A provider API: `"openai"` is the OpenAI Responses API, `"openai-chat"`
 * Chat Completions and the servers that copy it, `"anthropic"` the Messages
 * API and `"gemini"` the `generateContent` method.
 */
export type LlmProviderType = "openai" | "openai-chat" | "anthropic" | "gemini";
