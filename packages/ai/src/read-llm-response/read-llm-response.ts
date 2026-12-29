import type { LlmProviderType } from "../types/llm-provider.type.js";
import type {
    LlmCitationType,
    LlmFinishReasonType,
    LlmResponseType,
    LlmSourceType,
    LlmToolCallType,
    LlmUsageType,
    ReadLlmResponseArgumentsType,
} from "./read-llm-response.type.js";
import { isNode, toNode, toNodes, toText } from "../utils/node.util.js";
import type { NodeType } from "../utils/node.util.js";
import { toSourceKey } from "../utils/source-key.util.js";
import { createCall, readJsonCall } from "../utils/tool-call.util.js";

type PartsType = {
    texts: string[];
    reasonings: string[];
    sources: LlmSourceType[];
    cites: CiteType[];
    toolCalls: LlmToolCallType[];
    finishReason: LlmFinishReasonType;
    usage: LlmUsageType | undefined;
    turn: unknown;
};

/** A source cited for a range of the answer text. */
type CiteType = { source: LlmSourceType; start: number; end: number };

/** The text of one part of a reply, and where it starts in the answer. */
type AnswerType = { text: string; start: number };

const readers: Readonly<
    Record<LlmProviderType, (response: NodeType) => PartsType | undefined>
> = {
    openai: readResponses,
    "openai-chat": readChatCompletion,
    anthropic: readMessage,
    gemini: readGenerateContent,
};

/** The reasons of Anthropic, Chat Completions and Gemini in one set. */
const finishReasons: Readonly<Record<string, LlmFinishReasonType>> = {
    end_turn: "stop",
    stop_sequence: "stop",
    stop: "stop",
    STOP: "stop",
    tool_use: "toolCalls",
    tool_calls: "toolCalls",
    function_call: "toolCalls",
    max_tokens: "length",
    model_context_window_exceeded: "length",
    length: "length",
    model_length: "length",
    server_timeout: "length",
    MAX_TOKENS: "length",
    max_output_tokens: "length",
    refusal: "contentFilter",
    content_filter: "contentFilter",
    SAFETY: "contentFilter",
    RECITATION: "contentFilter",
    BLOCKLIST: "contentFilter",
    PROHIBITED_CONTENT: "contentFilter",
    SPII: "contentFilter",
    IMAGE_SAFETY: "contentFilter",
    IMAGE_PROHIBITED_CONTENT: "contentFilter",
    IMAGE_RECITATION: "contentFilter",
    pause_turn: "paused",
    compaction: "paused",
    schema_enforcement_failed: "error",
    MALFORMED_FUNCTION_CALL: "error",
    MALFORMED_RESPONSE: "error",
    UNEXPECTED_TOOL_CALL: "error",
    TOO_MANY_TOOL_CALLS: "error",
    MISSING_THOUGHT_SIGNATURE: "error",
};

/** Responses API items the app always answers. */
const appCallTypes = new Set([
    "computer_call",
    "local_shell_call",
    "shell_call",
    "apply_patch_call",
    "mcp_approval_request",
]);

/** Responses API items the app answers when their `execution` is `client`. */
const clientCallTypes = new Set([
    "tool_search_call",
    "video_metadata_call",
    "video_read_call",
]);

/** Fields of a Responses API item that are not about what to do. */
const itemKeys = new Set([
    "id",
    "call_id",
    "type",
    "status",
    "created_by",
    "caller",
]);

/**
 * Reads the text, reasoning, tool calls, sources, finish reason and token
 * usage out of a reply of OpenAI, Anthropic or Gemini.
 *
 * The reply is a whole one, not a stream chunk. Only the first choice or
 * candidate is read. Tools the provider runs itself, such as web search, and
 * images and audio are left out.
 *
 * With Anthropic compaction, `usage` adds the compaction entries of
 * `usage.iterations`, which the top-level counts leave out, so `inputTokens` is
 * what is billed and not the size of the context. Advisor calls and declined
 * fallback attempts run on other models, with other prices, and are not
 * counted:
 * https://platform.claude.com/docs/en/build-with-claude/compaction-threshold
 * and
 * https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool.
 *
 * `sources` lists the web pages and documents the reply cites, each once: two
 * citations of one URL are one source, and `citedText` is that of the first.
 * They are read from the `url_citation` annotations of Chat Completions; the
 * `url_citation` and `file_citation` annotations of the Responses API; the
 * `citations` of Anthropic text blocks; and the `groundingChunks` of Gemini,
 * whether or not a passage of the answer points to them. A citation of a
 * document, also of a page Anthropic fetched, may have no URL. The files of
 * a code interpreter and Gemini `citationMetadata` are not sources.
 *
 * `citations` says where in `text` the sources are cited, as string offsets:
 * `text.slice(start, end)` is the cited part, and a mark belongs at `end`.
 * Each entry names one source by its place in `sources`. A range that does not
 * fit the text is left out.
 *
 * - Responses API: the range of a `url_citation`, which can cover the link the
 *   model wrote, and is counted by OpenAI in code points. A `file_citation`
 *   has one position, so `start` equals `end`; OpenAI does not say in what
 *   unit, so it is left out when an emoji or another character of two string
 *   units stands before it.
 * - Anthropic: the whole text block that carries the citation.
 * - Gemini: the `groundingSupports`, counted by Gemini in UTF-8 bytes of one
 *   part. A range whose text differs from the segment's `text` is left out.
 * - Chat Completions: none. OpenAI does not say in what unit its offsets are.
 *
 * The field names follow the providers' documentation of 2026-12-23, and those
 * of the positions that of 2026-12-24:
 * https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create,
 * https://developers.openai.com/api/reference/resources/responses/streaming-events,
 * https://platform.claude.com/docs/en/api/messages/create and
 * https://ai.google.dev/api/generate-content.
 *
 * `turn` is what the next request of a conversation takes, as the reply holds
 * it: send back `{ role: "assistant", content: turn }` to Anthropic, `{ role:
 * "model", parts: turn }` to Gemini, the items of `turn` as `input` of the
 * Responses API, or `turn` as a message of Chat Completions.
 *
 * When the finish reason is `"length"`, a tool call may be cut off and should
 * not be run. A last function or custom tool call with no arguments at all is
 * then not valid. This does not apply to Gemini, whose calls arrive whole, or
 * to the items of the Responses API that are not functions or custom tools.
 *
 * The computer, shell, apply patch, tool search and video items of the
 * Responses API that your app runs, and an MCP approval request, are tool calls
 * too. Their `name` is the item type, such as `"apply_patch_call"`, and
 * `arguments` holds the other fields, such as `operation`. The `id` is the
 * `call_id` to answer with, or the approval request id. A shell call in a
 * hosted container is left out. Arguments that are empty text, `null` or left
 * out are read as `{}`, and a `content` list of an OpenAI-compatible server is
 * read as its parts.
 *
 * A reply that calls a tool and ended normally has `"toolCalls"` as its finish
 * reason. A refusal is `"contentFilter"`, with the refusal message in `text`; a
 * prompt Gemini blocked is `"contentFilter"` with no text. For `openai-chat`,
 * the reasoning is the `reasoning_content` or `reasoning` field that servers
 * such as DeepSeek and Groq add.
 *
 * The result is `undefined` for a value that is not a reply of the named
 * API, such as an error body. Nothing throws and no input is mutated.
 *
 * @example
 * readLlmResponse({
 *     provider: "anthropic",
 *     response: {
 *         type: "message",
 *         content: [{ type: "tool_use", id: "t1", name: "get_weather", input: { city: "Pune" } }],
 *         stop_reason: "tool_use",
 *         usage: { input_tokens: 20, cache_read_input_tokens: 100, output_tokens: 9 },
 *     },
 * })
 * // {
 * //     text: "",
 * //     reasoning: "",
 * //     sources: [],
 * //     citations: [],
 * //     toolCalls: [{ id: "t1", name: "get_weather", arguments: { city: "Pune" }, isValidArguments: true }],
 * //     finishReason: "toolCalls",
 * //     usage: { inputTokens: 120, cachedInputTokens: 100, cacheWriteTokens: 0, outputTokens: 9, reasoningTokens: 0 },
 * //     turn: [{ type: "tool_use", id: "t1", name: "get_weather", input: { city: "Pune" } }],
 * // }
 * readLlmResponse({ response: { error: {} }, provider: "openai" }) // undefined
 * @example
 * readLlmResponse({
 *     provider: "openai-chat",
 *     response: {
 *         choices: [{ finish_reason: "stop", message: {
 *             content: "Pune is warm.",
 *             annotations: [{ type: "url_citation", url_citation: { url: "https://example.com/pune", title: "Pune" } }],
 *         } }],
 *     },
 * })?.sources
 * // [{ url: "https://example.com/pune", title: "Pune", citedText: undefined, documentId: undefined, documentIndex: undefined }]
 * @example
 * readLlmResponse({
 *     provider: "anthropic",
 *     response: {
 *         type: "message",
 *         content: [
 *             { type: "text", text: "Today " },
 *             { type: "text", text: "it is warm.", citations: [{ type: "web_search_result_location", url: "https://example.com/pune" }] },
 *         ],
 *     },
 * })?.citations
 * // [{ sourceIndex: 0, start: 6, end: 17 }]
 * @see {@link restoreToolArguments} Undoes the nulls a strict OpenAI tool gives.
 * @see {@link parseLlmError} Reads an error reply.
 * @see {@link collectLlmStream} Gives the same shape for a streamed reply.
 * @see {@link readLlmStream} Reads a streamed reply part by part.
 */
export function readLlmResponse({
    response,
    provider,
}: ReadLlmResponseArgumentsType): LlmResponseType | undefined {
    if (!isNode(response)) return undefined;
    const parts = readers[provider](response);
    if (parts === undefined) return undefined;

    const { texts, reasonings, toolCalls, finishReason, usage } = parts;

    const sources = listOnce(parts.sources);

    return {
        text: texts.join(""),
        reasoning: reasonings.filter(Boolean).join("\n\n"),
        sources,
        citations: toCitations(parts.cites, sources),
        toolCalls,
        finishReason:
            finishReason === "stop" && toolCalls.length > 0
                ? "toolCalls"
                : finishReason,
        usage,
        turn: parts.turn,
    };
}

/** The sources without the later citations of one already listed. */
function listOnce(sources: LlmSourceType[]): LlmSourceType[] {
    const byKey = new Map<string, LlmSourceType>();
    for (const source of sources) {
        const key = toSourceKey(source);
        if (!byKey.has(key)) byKey.set(key, source);
    }

    return [...byKey.values()];
}

/** The citations by the place of their source in the list, each once. */
function toCitations(
    cites: CiteType[],
    sources: LlmSourceType[],
): LlmCitationType[] {
    const indexes = new Map(
        sources.map((source, index) => [toSourceKey(source), index]),
    );
    const byRange = new Map<string, LlmCitationType>();
    for (const { source, start, end } of cites) {
        const sourceIndex = indexes.get(toSourceKey(source))!;
        const key = `${sourceIndex} ${start} ${end}`;
        byRange.set(key, { sourceIndex, start, end });
    }

    return [...byRange.values()];
}

/** Reads a `response` object of the OpenAI Responses API. */
function readResponses(response: NodeType): PartsType | undefined {
    const { output, status, incomplete_details: incomplete } = response;
    if (!Array.isArray(output)) return undefined;

    const parts = createParts(
        readUsage(response["usage"], (usage) => {
            const input = toNode(usage["input_tokens_details"]);

            return {
                inputTokens: toCount(usage["input_tokens"]),
                cachedInputTokens: toCount(input["cached_tokens"]),
                cacheWriteTokens: toCount(input["cache_write_tokens"]),
                outputTokens: toCount(usage["output_tokens"]),
                reasoningTokens: toCount(
                    toNode(usage["output_tokens_details"])["reasoning_tokens"],
                ),
            };
        }),
    );
    parts.turn = output;
    let isRefused = false;
    let offset = 0;
    for (const item of toNodes(output)) {
        if (item["type"] === "function_call") {
            parts.toolCalls.push(
                readJsonCall(item["call_id"], item["name"], item["arguments"]),
            );
        } else if (item["type"] === "custom_tool_call") {
            parts.toolCalls.push(
                createCall(item["call_id"], item["name"], item["input"]),
            );
        } else if (isAppCall(item)) {
            parts.toolCalls.push(readItemCall(item));
        } else if (item["type"] === "reasoning") {
            for (const part of toNodes(item["summary"])) {
                parts.reasonings.push(toText(part["text"]));
            }
            for (const part of toNodes(item["content"])) {
                parts.reasonings.push(toText(part["text"]));
            }
        } else if (item["type"] === "message") {
            for (const part of toNodes(item["content"])) {
                isRefused ||= part["type"] === "refusal";
                const text = toText(part["text"] ?? part["refusal"]);
                parts.texts.push(text);
                readAnnotations(part["annotations"], parts, {
                    text,
                    start: offset,
                });
                offset += text.length;
            }
        }
    }

    if (status === "completed") {
        parts.finishReason = isRefused ? "contentFilter" : "stop";
    } else if (status === "incomplete") {
        parts.finishReason = readFinishReason(toNode(incomplete)["reason"]);
    } else if (status === "failed") {
        parts.finishReason = "error";
    }

    const last = toNodes(output).at(-1);
    markCutOff(
        parts,
        (last?.["type"] === "function_call" && isUnsent(last["arguments"])) ||
            (last?.["type"] === "custom_tool_call" && isUnsent(last["input"])),
    );

    return parts;
}

/** The parts of a reply before anything is read into them. */
function createParts(usage: LlmUsageType | undefined): PartsType {
    return {
        texts: [],
        reasonings: [],
        sources: [],
        cites: [],
        toolCalls: [],
        finishReason: "other",
        usage,
        turn: undefined,
    };
}

/** Counts the usage object of a reply, when it has one. */
function readUsage(
    usage: unknown,
    count: (usage: NodeType) => LlmUsageType,
): LlmUsageType | undefined {
    return isNode(usage) ? count(usage) : undefined;
}

/** The count, or 0: Gemini and others leave a zero count out. */
function toCount(value: unknown): number {
    return typeof value === "number" ? value : 0;
}

/** Whether a Responses API item waits for the app to answer it. */
function isAppCall(item: NodeType): boolean {
    const type = toText(item["type"]);
    if (clientCallTypes.has(type)) return item["execution"] === "client";

    // A shell call in a hosted container is run by OpenAI.
    return (
        appCallTypes.has(type) &&
        toNode(item["environment"])["type"] !== "container_reference"
    );
}

/** The tool call of an item that has no function name of its own. */
function readItemCall(item: NodeType): LlmToolCallType {
    const fields = Object.fromEntries(
        Object.entries(item).filter(([key]) => !itemKeys.has(key)),
    );

    // An approval request has no `call_id`: it is answered by its `id`.
    return createCall(item["call_id"] ?? item["id"], item["type"], fields);
}

/** Reads a `chat.completion` object. */
function readChatCompletion(response: NodeType): PartsType | undefined {
    const choice = toNodes(response["choices"])[0];
    const message = choice?.["message"];
    if (choice === undefined || !isNode(message)) return undefined;
    const content = message["content"] ?? "";
    if (typeof content !== "string" && !Array.isArray(content)) {
        return undefined;
    }

    const parts = createParts(
        readUsage(response["usage"], (usage) => {
            const input = toNode(usage["prompt_tokens_details"]);

            return {
                inputTokens: toCount(usage["prompt_tokens"]),
                cachedInputTokens: toCount(input["cached_tokens"]),
                cacheWriteTokens: toCount(input["cache_write_tokens"]),
                outputTokens: toCount(usage["completion_tokens"]),
                reasoningTokens: toCount(
                    toNode(usage["completion_tokens_details"])[
                        "reasoning_tokens"
                    ],
                ),
            };
        }),
    );
    parts.turn = message;
    const refusal = toText(message["refusal"]);
    readContent(content, parts);
    readAnnotations(message["annotations"], parts);
    parts.texts.push(refusal);
    // Either field can be there and empty beside the other.
    parts.reasonings.push(
        toText(message["reasoning_content"]) || toText(message["reasoning"]),
    );
    for (const call of toNodes(message["tool_calls"])) {
        if (call["type"] === "custom") {
            const custom = toNode(call["custom"]);
            parts.toolCalls.push(
                createCall(call["id"], custom["name"], custom["input"]),
            );
        } else {
            const called = toNode(call["function"]);
            parts.toolCalls.push(
                readJsonCall(call["id"], called["name"], called["arguments"]),
            );
        }
    }

    const legacy = message["function_call"];
    if (isNode(legacy)) {
        parts.toolCalls.push(
            readJsonCall(undefined, legacy["name"], legacy["arguments"]),
        );
    }

    const reason = readFinishReason(choice["finish_reason"]);
    parts.finishReason =
        refusal && reason === "stop" ? "contentFilter" : reason;
    const last = toNodes(message["tool_calls"]).at(-1) ?? { function: legacy };
    markCutOff(
        parts,
        isUnsent(
            last["type"] === "custom"
                ? toNode(last["custom"])["input"]
                : toNode(last["function"])["arguments"],
        ),
    );

    return parts;
}

/** Reads the `content` of a chat message: its text, or its list of parts. */
function readContent(content: unknown, parts: PartsType): void {
    if (typeof content === "string") parts.texts.push(content);
    for (const part of toNodes(content)) {
        if (part["type"] === "thinking") {
            for (const thought of toNodes(part["thinking"])) {
                parts.reasonings.push(toText(thought["text"]));
            }
        } else {
            parts.texts.push(toText(part["text"]));
        }
    }
}

/**
 * Reads the citation annotations of OpenAI. Chat Completions nests the fields
 * of a `url_citation` under that name, and the Responses API does not.
 * Positions are read only when `answer`, a part of the Responses API, is given.
 */
function readAnnotations(
    annotations: unknown,
    parts: PartsType,
    answer?: AnswerType,
): void {
    // The Responses API counts code points.
    const offsets = answer && toOffsets(answer.text, () => 1);
    for (const annotation of toNodes(annotations)) {
        if (annotation["type"] === "url_citation") {
            const { url, title, start_index, end_index } = isNode(
                annotation["url_citation"],
            )
                ? annotation["url_citation"]
                : annotation;
            const source = addSource(parts, { url, title });
            if (!source || !offsets) continue;
            const range = toRange(offsets, start_index, end_index);
            if (range) addCite(parts, source, range, answer.start);
        } else if (annotation["type"] === "file_citation") {
            const { file_id: documentId, filename: title, index } = annotation;
            const source = addSource(parts, { documentId, title });
            // The unit of `index` is not stated: it is used only where code
            // points and string units give the same position.
            if (!source || typeof index !== "number") continue;
            if (offsets?.[index] !== index) continue;
            addCite(parts, source, [index, index], answer!.start);
        }
    }
}

/**
 * The string offset for each offset a provider counts in `text`, where
 * `sizeOf` is what one code point counts. An offset inside a character has
 * no entry.
 */
function toOffsets(
    text: string,
    sizeOf: (codePoint: number) => number,
): number[] {
    const offsets = [0];
    let counted = 0;
    let units = 0;
    for (const character of text) {
        counted += sizeOf(character.codePointAt(0)!);
        units += character.length;
        offsets[counted] = units;
    }

    return offsets;
}

/** Adds and gives a source from the fields that hold text, when there is one. */
function addSource(
    parts: PartsType,
    fields: Partial<Record<keyof LlmSourceType, unknown>>,
): LlmSourceType | undefined {
    const source: LlmSourceType = {
        url: toOptionalText(fields.url),
        title: toOptionalText(fields.title),
        citedText: toOptionalText(fields.citedText),
        documentId: toOptionalText(fields.documentId),
        documentIndex:
            typeof fields.documentIndex === "number"
                ? fields.documentIndex
                : undefined,
    };
    const isEmpty = Object.values(source).every((value) => value === undefined);
    if (isEmpty) return undefined;
    parts.sources.push(source);

    return source;
}

/** The string range of a provider's range, or `undefined` when it does not fit. */
function toRange(
    offsets: number[],
    start: unknown,
    end: unknown,
): [number, number] | undefined {
    if (typeof start !== "number" || typeof end !== "number") return undefined;
    const from = offsets[start];
    const to = offsets[end];
    if (from === undefined || to === undefined || from > to) return undefined;

    return [from, to];
}

/** Adds a citation of a range of the part that starts at `base`. */
function addCite(
    parts: PartsType,
    source: LlmSourceType,
    [start, end]: [number, number],
    base: number,
): void {
    parts.cites.push({ source, start: base + start, end: base + end });
}

/** The text, or `undefined` when there is none. */
function toOptionalText(value: unknown): string | undefined {
    return toText(value) || undefined;
}

/** Reads a `message` object of the Anthropic Messages API. */
function readMessage(response: NodeType): PartsType | undefined {
    const { type, content } = response;
    if (type !== "message" || !Array.isArray(content)) return undefined;

    const parts = createParts(
        readUsage(response["usage"], (usage) => {
            // The top-level counts leave a compaction out, which is billed.
            const billed = [
                usage,
                ...toNodes(usage["iterations"]).filter(
                    (iteration) => iteration["type"] === "compaction",
                ),
            ];
            const sum = (key: string): number =>
                billed.reduce((total, one) => total + toCount(one[key]), 0);
            // Anthropic counts cached tokens apart from `input_tokens`.
            const cached = sum("cache_read_input_tokens");
            const written = sum("cache_creation_input_tokens");

            return {
                inputTokens: sum("input_tokens") + cached + written,
                cachedInputTokens: cached,
                cacheWriteTokens: written,
                outputTokens: sum("output_tokens"),
                reasoningTokens: toCount(
                    toNode(usage["output_tokens_details"])["thinking_tokens"],
                ),
            };
        }),
    );
    parts.turn = content;
    let offset = 0;
    for (const block of toNodes(content)) {
        if (block["type"] === "text") {
            const text = toText(block["text"]);
            const end = offset + text.length;
            parts.texts.push(text);
            for (const citation of toNodes(block["citations"])) {
                const source = readCitation(citation, parts);
                if (source && text) {
                    parts.cites.push({ source, start: offset, end });
                }
            }

            offset = end;
        } else if (block["type"] === "thinking") {
            parts.reasonings.push(toText(block["thinking"]));
        } else if (block["type"] === "tool_use") {
            parts.toolCalls.push(
                createCall(block["id"], block["name"], block["input"]),
            );
        }
    }

    parts.finishReason = readFinishReason(response["stop_reason"]);
    const last = toNodes(content).at(-1);
    markCutOff(
        parts,
        last?.["type"] === "tool_use" &&
            Object.keys(toNode(last["input"])).length === 0,
    );

    return parts;
}

/** Reads one citation of an Anthropic text block, and gives its source. */
function readCitation(
    citation: NodeType,
    parts: PartsType,
): LlmSourceType | undefined {
    const { type, title, cited_text: citedText } = citation;
    if (type === "web_search_result_location") {
        return addSource(parts, { url: citation["url"], title, citedText });
    } else if (type === "search_result_location") {
        // `source` is what the app gave: an address or any other identifier.
        const source = toText(citation["source"]);
        const field = /^https?:\/\//i.test(source) ? "url" : "documentId";
        return addSource(parts, { [field]: source, title, citedText });
    } else if (
        type === "char_location" ||
        type === "page_location" ||
        type === "content_block_location"
    ) {
        return addSource(parts, {
            title: citation["document_title"],
            citedText,
            documentId: citation["file_id"],
            documentIndex: citation["document_index"],
        });
    }

    return undefined;
}

/** Reads a `GenerateContentResponse` of Gemini. */
function readGenerateContent(response: NodeType): PartsType | undefined {
    const { candidates, promptFeedback } = response;
    const isBlocked = isNode(promptFeedback) && "blockReason" in promptFeedback;
    const candidate = toNodes(candidates)[0];
    if (candidate === undefined && !isBlocked) return undefined;

    const parts = createParts(
        readUsage(response["usageMetadata"], (usage) => {
            // Thought and tool-use prompt tokens are counted apart.
            const thoughts = toCount(usage["thoughtsTokenCount"]);

            return {
                inputTokens:
                    toCount(usage["promptTokenCount"]) +
                    toCount(usage["toolUsePromptTokenCount"]),
                cachedInputTokens: toCount(usage["cachedContentTokenCount"]),
                cacheWriteTokens: 0,
                outputTokens: toCount(usage["candidatesTokenCount"]) + thoughts,
                reasoningTokens: thoughts,
            };
        }),
    );
    if (candidate === undefined) {
        parts.finishReason = "contentFilter";
        return parts;
    }

    const turn = toNode(candidate["content"])["parts"];
    parts.turn = turn;
    const answers = new Map<unknown, AnswerType>();
    let offset = 0;
    // `partIndex` counts every entry of the list.
    for (const [index, entry] of (Array.isArray(turn) ? turn : []).entries()) {
        const part = toNode(entry);
        const call = part["functionCall"];
        if (isNode(call)) {
            parts.toolCalls.push(
                createCall(call["id"], call["name"], call["args"] ?? {}),
            );
        } else if (part["thought"]) {
            parts.reasonings.push(toText(part["text"]));
        } else {
            const text = toText(part["text"]);
            parts.texts.push(text);
            answers.set(index, { text, start: offset });
            offset += text.length;
        }
    }

    readGrounding(candidate["groundingMetadata"], parts, answers);
    parts.finishReason = readFinishReason(candidate["finishReason"]);

    return parts;
}

/**
 * Reads the grounding chunks of a Gemini candidate, and the ranges of
 * `answers`, its answer parts by part index, that the chunks support.
 */
function readGrounding(
    metadata: unknown,
    parts: PartsType,
    answers: Map<unknown, AnswerType>,
): void {
    const { groundingChunks, groundingSupports } = toNode(metadata);
    // A support names a chunk by its place, so no entry is left out here.
    const chunks: unknown[] = Array.isArray(groundingChunks)
        ? groundingChunks
        : [];
    const sources = chunks.map((entry) => {
        const chunk = toNode(entry);
        const image = toNode(chunk["image"]);
        const context = toNode(chunk["retrievedContext"]);
        const page = toNode(chunk["web"] ?? chunk["maps"]);

        return addSource(parts, {
            url: page["uri"] ?? context["uri"] ?? image["sourceUri"],
            title: page["title"] ?? context["title"] ?? image["title"],
            citedText: context["text"],
        });
    });

    const tables = new Map<unknown, number[]>();
    for (const support of toNodes(groundingSupports)) {
        const segment = toNode(support["segment"]);
        const partIndex = segment["partIndex"] ?? 0;
        const answer = answers.get(partIndex);
        if (answer === undefined) continue;
        const offsets =
            tables.get(partIndex) ?? toOffsets(answer.text, countBytes);
        tables.set(partIndex, offsets);
        // Gemini leaves a zero out.
        const range = toRange(
            offsets,
            segment["startIndex"] ?? 0,
            segment["endIndex"],
        );
        if (range === undefined) continue;
        const { text } = segment;
        if (typeof text === "string" && answer.text.slice(...range) !== text) {
            continue;
        }

        const indices = support["groundingChunkIndices"];
        for (const index of Array.isArray(indices) ? indices : []) {
            const source = sources[index as number];
            if (source) addCite(parts, source, range, answer.start);
        }
    }
}

/** How many bytes of UTF-8 one code point takes. */
function countBytes(codePoint: number): number {
    if (codePoint < 0x80) return 1;
    if (codePoint < 0x800) return 2;

    return codePoint < 0x10000 ? 3 : 4;
}

/** The shared name of a provider's finish reason. */
function readFinishReason(reason: unknown): LlmFinishReasonType {
    return typeof reason === "string" && Object.hasOwn(finishReasons, reason)
        ? finishReasons[reason]!
        : "other";
}

/**
 * Marks the last call as not valid when the token limit cut the reply off
 * before any of its arguments were sent.
 */
function markCutOff(parts: PartsType, hasNoArguments: boolean): void {
    const call = parts.toolCalls.at(-1);
    if (parts.finishReason !== "length" || !hasNoArguments || !call) return;
    parts.toolCalls[parts.toolCalls.length - 1] = {
        ...call,
        isValidArguments: false,
    };
}

/** Whether no arguments, or free text, of a call arrived. */
function isUnsent(sent: unknown): boolean {
    return (sent ?? "") === "";
}
