/**
 * The provider whose schema rules and tool shape are used. `"openai"` is the
 * OpenAI Responses API and `"openai-chat"` is Chat Completions, which most
 * OpenAI-compatible servers take; both follow the same schema rules.
 */
export type ToolSchemaProviderType =
    "openai" | "openai-chat" | "anthropic" | "gemini" | "mcp";
