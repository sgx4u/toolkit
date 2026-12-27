/**
 * A provider message format: `"openai-chat"` is OpenAI Chat Completions and
 * the servers that copy it, `"openai-responses"` the OpenAI Responses API,
 * `"anthropic"` the Messages API and `"gemini"` the `generateContent` method.
 */
export type PromptProviderType =
    "openai-chat" | "openai-responses" | "anthropic" | "gemini";

/**
 * Fields of a provider that the neutral shape has no place for, such as
 * `cache_control`. The converter of that provider writes them back and the
 * others ignore them.
 */
export type PromptProviderFieldsType = Partial<
    Record<PromptProviderType, Record<string, unknown>>
>;

/** Where the bytes of an image or a file are: a URL, or Base64 text. */
export type PromptSourceType =
    | {
          /** The address of the image or file. */
          url: string;
          /** Its media type, such as `"image/png"`, when known. */
          mediaType?: string;
          /** Not used with a URL. */
          data?: never;
      }
    | {
          /** The content as Base64, without a `data:` prefix. */
          data: string;
          /** Its media type, such as `"image/png"`. */
          mediaType: string;
          /** Not used with Base64. */
          url?: never;
      };

/** A piece of text. */
export type PromptTextPartType = {
    /** The kind of part. */
    type: "text";
    /** The text. */
    text: string;
    /** The signature Gemini put on this part, sent back as it came. */
    thoughtSignature?: string;
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/** An image. */
export type PromptImagePartType = PromptSourceType & {
    /** The kind of part. */
    type: "image";
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/** A file such as a PDF or an audio recording. */
export type PromptFilePartType = PromptSourceType & {
    /** The kind of part. */
    type: "file";
    /** The file name or title. */
    name?: string;
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/** A tool the model asked the app to run. */
export type PromptToolCallPartType = {
    /** The kind of part. */
    type: "toolCall";
    /** The id its result answers. Only Gemini may give none. */
    id: string | undefined;
    /** The name of the tool. */
    name: string;
    /** The parsed arguments, or their JSON text. */
    arguments: unknown;
    /** The signature Gemini put on this call, sent back as it came. */
    thoughtSignature?: string;
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/** Reasoning a model wrote before it answered, to be sent back to it. */
export type PromptReasoningPartType = {
    /** The kind of part. */
    type: "reasoning";
    /** The provider that wrote it. No other provider accepts it. */
    provider: "anthropic" | "gemini";
    /** The reasoning text, which may be empty. */
    text: string;
    /** The signature that proves the text is unchanged. */
    signature?: string;
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/**
 * A part only one provider knows, kept as it came so that a round trip loses
 * nothing.
 */
export type PromptProviderPartType = {
    /** The kind of part. */
    type: "provider";
    /** The provider whose converter can write it. */
    provider: PromptProviderType;
    /** The part exactly as the provider shapes it. */
    value: Record<string, unknown>;
};

/** One part of the content of a message. */
export type PromptPartType =
    | PromptTextPartType
    | PromptImagePartType
    | PromptFilePartType
    | PromptToolCallPartType
    | PromptReasoningPartType
    | PromptProviderPartType;

/** Instructions for the model. */
export type PromptSystemMessageType = {
    /** Who wrote the message. */
    role: "system";
    /** The instructions. */
    content: string | (PromptTextPartType | PromptProviderPartType)[];
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/** What the user says. */
export type PromptUserMessageType = {
    /** Who wrote the message. */
    role: "user";
    /** What is said. */
    content:
        | string
        | (
              | PromptTextPartType
              | PromptImagePartType
              | PromptFilePartType
              | PromptProviderPartType
          )[];
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/** What the model said and asked for. */
export type PromptAssistantMessageType = {
    /** Who wrote the message. */
    role: "assistant";
    /** The reply, with its tool calls and reasoning. */
    content: string | PromptPartType[];
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/** The result of one tool call. */
export type PromptToolMessageType = {
    /** Who wrote the message. */
    role: "tool";
    /** The id of the call it answers, when the call has one. */
    toolCallId: string | undefined;
    /** The name of the tool. Gemini needs it when the call is not in the list. */
    name?: string;
    /** What the tool returned. */
    content:
        | string
        | (
              | PromptTextPartType
              | PromptImagePartType
              | PromptFilePartType
              | PromptProviderPartType
          )[];
    /** `true` when the tool failed. */
    isError?: boolean;
    /** Fields only one provider knows, written back by its converter. */
    providerFields?: PromptProviderFieldsType;
};

/** One message of the neutral list every converter reads or writes. */
export type PromptMessageType =
    | PromptSystemMessageType
    | PromptUserMessageType
    | PromptAssistantMessageType
    | PromptToolMessageType;
