import type { ReadServerSentEventsArgumentsType } from "@sgx4u/http";
import type {
    LlmFinishReasonType,
    LlmSourceType,
    LlmToolCallType,
    LlmUsageType,
} from "../read-llm-response/read-llm-response.type.js";
import type { LlmProviderType } from "../types/llm-provider.type.js";

/** Arguments of `readLlmStream` and `collectLlmStream`. */
export type ReadLlmStreamArgumentsType = {
    /**
     * The response of the streaming request, its body, or any stream or async
     * iterable of its bytes or text, in the `text/event-stream` format. Ask
     * Gemini for it with `streamGenerateContent?alt=sse`.
     */
    source: ReadServerSentEventsArgumentsType["source"];
    /** The API the reply comes from. */
    provider: LlmProviderType;
    /** Stops the read: it rejects with the abort reason. */
    signal?: AbortSignal;
    /**
     * The most characters one server-sent event may hold, for a reply with
     * large images. A number above 0, or `Infinity` for no limit.
     *
     * @defaultValue 10000000
     */
    maximumEventSize?: number;
};

/**
 * One piece of a streamed reply: `"text"` and `"reasoning"` are the next
 * characters of each, `"source"` a web page or document the reply cites,
 * `"citation"` a range of the text that cites one: `start` and `end` are
 * offsets in the `"text"` parts joined, and `sourceIndex` counts the `"source"`
 * parts from 0, `"toolCallDelta"` the next characters of a tool call's
 * arguments, `"toolCall"` a whole call ready to run, `"usage"` the token counts
 * of the reply, and `"finish"` why it ended, with `turn` as in
 * `LlmResponseType`. `index` numbers the tool calls of one reply from 0, so
 * deltas can be matched to their call.
 */
export type LlmStreamPartType =
    | { type: "text"; text: string }
    | { type: "reasoning"; text: string }
    | { type: "source"; source: LlmSourceType }
    | { type: "citation"; sourceIndex: number; start: number; end: number }
    | {
          type: "toolCallDelta";
          index: number;
          id: string | undefined;
          name: string;
          argumentsText: string;
      }
    | { type: "toolCall"; index: number; toolCall: LlmToolCallType }
    | { type: "usage"; usage: LlmUsageType }
    | { type: "finish"; finishReason: LlmFinishReasonType; turn: unknown };

/** The error for a stream that reports an error or ends too early. */
export type LlmStreamErrorType = Error & {
    /** Always `"LlmStreamError"`. */
    name: "LlmStreamError";
    /**
     * The error object the provider sent, or `undefined` when the stream was
     * cut off or holds Gemini arguments streamed in pieces. To read it, give
     * the caught error itself to `parseLlmError`: this field alone is not in
     * a shape that function reads for every provider.
     */
    error: unknown;
    /** Whether the stream ended before the reply was complete. */
    isCutOff: boolean;
};
