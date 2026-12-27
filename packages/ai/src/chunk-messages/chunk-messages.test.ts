import { describe, expect, it } from "vitest";
import { chunkMessages } from "./chunk-messages.js";

const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;
const countChars = (text: string): number => text.length;

type Message = { role: string; content: string };

describe("chunkMessages", () => {
    it("returns no chunk for an empty history", () => {
        expect(
            chunkMessages({
                messages: [],
                maxTokens: 4,
                countTokens: countWords,
            }),
        ).toEqual([]);
    });

    it("returns a history that fits as one chunk of the same objects", () => {
        const messages: Message[] = [
            { role: "user", content: "One two" },
            { role: "assistant", content: "Three" },
        ];
        const chunks = chunkMessages({
            messages,
            maxTokens: 10,
            countTokens: countWords,
        });

        expect(chunks).toHaveLength(1);
        expect(chunks[0]!.messages[0]).toBe(messages[0]);
        expect(chunks[0]).toMatchObject({ start: 0, end: 2, tokenCount: 3 });
    });

    it("cuts between messages and stays within the limit", () => {
        const messages: Message[] = [
            { role: "user", content: "One two three" },
            { role: "assistant", content: "Four five" },
            { role: "user", content: "Six seven eight" },
        ];

        expect(
            chunkMessages({
                messages,
                maxTokens: 5,
                countTokens: countWords,
                separator: " ",
            }),
        ).toEqual([
            {
                messages: [messages[0], messages[1]],
                start: 0,
                end: 2,
                tokenCount: 5,
            },
            {
                messages: [messages[2]],
                start: 2,
                end: 3,
                tokenCount: 3,
            },
        ]);
    });

    it("keeps a tool_result block with its tool_use in one chunk", () => {
        const messages = [
            { role: "user", content: "What is the weather in Pune?" },
            { role: "assistant", content: [{ type: "tool_use" }] },
            { role: "user", content: [{ type: "tool_result" }] },
            { role: "assistant", content: "Sunny." },
        ];

        expect(
            chunkMessages<object>({
                messages,
                maxTokens: 2,
                countTokens: () => 0,
                overheadTokens: 1,
            }).map(({ start, end }) => [start, end]),
        ).toEqual([
            [0, 1],
            [1, 3],
            [3, 4],
        ]);
    });

    it("keeps a tool result with the call it answers", () => {
        const messages: Message[] = [
            { role: "user", content: "Weather?" },
            { role: "assistant", content: "Call" },
            { role: "tool", content: "Sun" },
            { role: "user", content: "Thanks" },
        ];
        const chunks = chunkMessages({
            messages,
            maxTokens: 8,
            countTokens: countChars,
            separator: "",
        });

        for (const chunk of chunks) {
            const roles = chunk.messages.map((message) => message.role);
            const toolAt = roles.indexOf("tool");
            if (toolAt === 0) expect(chunk.start).toBe(0);
            if (toolAt > 0) expect(roles[toolAt - 1]).toBe("assistant");
        }
        expect(
            chunks.some(
                (chunk) =>
                    chunk.messages.some((message) => message.role === "tool") &&
                    chunk.messages.some(
                        (message) => message.role === "assistant",
                    ),
            ),
        ).toBe(true);
    });

    it("repeats overlapMessages at the start of the next chunk", () => {
        const messages: Message[] = [
            { role: "user", content: "aa" },
            { role: "user", content: "bb" },
            { role: "user", content: "cc" },
            { role: "user", content: "dd" },
        ];

        expect(
            chunkMessages({
                messages,
                maxTokens: 4,
                countTokens: countChars,
                separator: "",
                overlapMessages: 1,
            }).map((chunk) => ({
                start: chunk.start,
                end: chunk.end,
                texts: chunk.messages.map((message) => message.content),
            })),
        ).toEqual([
            { start: 0, end: 2, texts: ["aa", "bb"] },
            { start: 1, end: 3, texts: ["bb", "cc"] },
            { start: 2, end: 4, texts: ["cc", "dd"] },
        ]);
    });

    it("repeats fewer messages when the overlap would not fit", () => {
        const messages: Message[] = [
            { role: "user", content: "aaaa" },
            { role: "user", content: "bbbb" },
            { role: "user", content: "cccc" },
        ];
        const chunks = chunkMessages({
            messages,
            maxTokens: 4,
            countTokens: countChars,
            separator: "",
            overlapMessages: 2,
        });

        expect(chunks.every((chunk) => chunk.tokenCount <= 4)).toBe(true);
        expect(chunks[1]!.messages.map((message) => message.content)).toEqual([
            "bbbb",
        ]);
    });

    it("throws when one message does not fit alone", () => {
        expect(() =>
            chunkMessages({
                messages: [{ role: "user", content: "A very long message" }],
                maxTokens: 2,
                countTokens: countWords,
            }),
        ).toThrow(
            new RangeError(
                "chunkMessages: maxTokens must be at least the token count of a message with the messages kept with it, received 2",
            ),
        );
    });

    it("does not overlap a tool result without the call it answers", () => {
        const messages: Message[] = [
            { role: "user", content: "aa" },
            { role: "assistant", content: "bb" },
            { role: "tool", content: "cc" },
            { role: "user", content: "dd" },
        ];
        const chunks = chunkMessages({
            messages,
            maxTokens: 6,
            countTokens: countChars,
            separator: "",
            overlapMessages: 1,
        });

        for (const chunk of chunks) {
            if (chunk.messages[0]?.role === "tool") {
                expect(chunk.start).toBe(0);
            }
        }
        expect(chunks.every((chunk) => chunk.tokenCount <= 6)).toBe(true);
    });

    it("counts overhead and a custom text", () => {
        const messages = [
            { role: "user", parts: ["aa"] },
            { role: "user", parts: ["bbbb"] },
        ];

        expect(
            chunkMessages({
                messages,
                maxTokens: 6,
                countTokens: countChars,
                toText: (message) => message.parts.join(""),
                overheadTokens: 1,
                separator: "",
            }).map((chunk) => chunk.messages),
        ).toEqual([[messages[0]], [messages[1]]]);
    });

    it("throws a RangeError for a bad overheadTokens", () => {
        expect(() =>
            chunkMessages({
                messages: [{ role: "user", content: "Hi" }],
                maxTokens: 4,
                overheadTokens: -1,
            }),
        ).toThrow(
            new RangeError(
                "chunkMessages: overheadTokens must be a non-negative integer, received -1",
            ),
        );
    });

    it("throws a RangeError for a bad maxTokens or overlapMessages", () => {
        expect(() =>
            chunkMessages({
                messages: [{ role: "user", content: "Hi" }],
                maxTokens: 0,
            }),
        ).toThrow(
            new RangeError(
                "chunkMessages: maxTokens must be a positive integer, received 0",
            ),
        );
        expect(() =>
            chunkMessages({
                messages: [{ role: "user", content: "Hi" }],
                maxTokens: 4,
                overlapMessages: -1,
            }),
        ).toThrow(
            new RangeError(
                "chunkMessages: overlapMessages must be a non-negative integer, received -1",
            ),
        );
    });

    it("matches a brute-force pack on random histories", () => {
        let matched = 0;
        for (let seed = 1; seed <= 40; seed += 1) {
            const messages = randomHistory(seed);
            const maxTokens = 6 + (seed % 5);
            let chunks;
            try {
                chunks = chunkMessages({
                    messages,
                    maxTokens,
                    countTokens: countChars,
                    separator: "",
                });
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
                continue;
            }
            expect(chunks).toEqual(bruteForce(messages, maxTokens));
            for (const chunk of chunks) {
                expect(chunk.tokenCount).toBeLessThanOrEqual(maxTokens);
            }
            matched += 1;
        }
        expect(matched).toBeGreaterThan(15);
    });

    it("splits a very long history in reasonable time", () => {
        const messages = Array.from({ length: 20_000 }, () => ({
            role: "user",
            content: "one two",
        }));
        const started = Date.now();
        const chunks = chunkMessages({
            messages,
            maxTokens: 10_000,
            overlapMessages: 5,
        });
        expect(chunks.at(-1)?.end).toBe(20_000);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("does not change its arguments", () => {
        const messages = Object.freeze([
            Object.freeze({ role: "user", content: "Hi" }),
        ]);
        const options = Object.freeze({
            messages,
            maxTokens: 4,
            countTokens: countChars,
        });

        expect(chunkMessages(options)[0]!.messages[0]).toBe(messages[0]);
    });
});

/** Builds a short history from a seed. */
function randomHistory(seed: number): Message[] {
    let state = seed >>> 0;
    const next = (): number => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state;
    };
    const messages: Message[] = [];
    const count = 3 + (next() % 5);
    for (let index = 0; index < count; index += 1) {
        if (next() % 4 === 0) {
            messages.push({
                role: "assistant",
                content: "C".repeat(1 + (next() % 3)),
            });
            messages.push({
                role: "tool",
                content: "T".repeat(1 + (next() % 2)),
            });
        } else {
            messages.push({
                role: "user",
                content: "M".repeat(1 + (next() % 4)),
            });
        }
    }

    return messages;
}

/** Packs units greedily, as a caller would by trying every cut. */
function bruteForce(
    messages: Message[],
    maxTokens: number,
): {
    messages: Message[];
    start: number;
    end: number;
    tokenCount: number;
}[] {
    const units: { start: number; end: number }[] = [];
    let start = 0;
    for (let index = 1; index < messages.length; index += 1) {
        if (messages[index]!.role !== "tool") {
            units.push({ start, end: index });
            start = index;
        }
    }
    units.push({ start, end: messages.length });
    const count = (from: number, to: number): number =>
        messages
            .slice(from, to)
            .map((message) => message.content)
            .join("").length;
    for (const unit of units) {
        if (count(unit.start, unit.end) > maxTokens) {
            throw new RangeError("too big");
        }
    }
    const chunks = [];
    let unitIndex = 0;
    while (unitIndex < units.length) {
        let last = unitIndex;
        const chunkStart = units[unitIndex]!.start;
        while (
            last + 1 < units.length &&
            count(chunkStart, units[last + 1]!.end) <= maxTokens
        ) {
            last += 1;
        }
        const end = units[last]!.end;
        chunks.push({
            messages: messages.slice(chunkStart, end),
            start: chunkStart,
            end,
            tokenCount: count(chunkStart, end),
        });
        unitIndex = last + 1;
    }

    return chunks;
}

describe("chunkMessages with calls that are answered later", () => {
    const user = { role: "user", content: "q" };
    const reasoning = { type: "reasoning" };
    const note = { type: "message", role: "assistant" };
    const call = (id: string) => ({ type: "function_call", call_id: id });
    const out = (id: string) => ({ type: "function_call_output", call_id: id });
    const countItems = (text: string): number => text.split("\n").length;

    it.each([
        {
            messages: [
                user,
                reasoning,
                call("a"),
                reasoning,
                call("b"),
                out("a"),
                out("b"),
            ],
            kept: 6,
        },
        {
            messages: [user, call("a"), note, call("b"), out("a"), out("b")],
            kept: 5,
        },
        { messages: [user, call("a"), note, out("a")], kept: 3 },
        {
            messages: [
                user,
                call("a"),
                reasoning,
                call("b"),
                out("a"),
                out("b"),
            ],
            kept: 5,
        },
        {
            messages: [
                user,
                { type: "mcp_approval_request", id: "m" },
                note,
                { type: "mcp_approval_response", approval_request_id: "m" },
            ],
            kept: 3,
        },
    ])(
        "keeps the $kept items from a call to its answer together",
        ({ messages, kept }) => {
            const run = (maxTokens: number) =>
                chunkMessages<object>({
                    messages,
                    maxTokens,
                    countTokens: countItems,
                });

            expect(() => run(kept - 1)).toThrow(RangeError);
            expect(run(kept).map((part) => part.messages)).toEqual([
                [user],
                messages.slice(1),
            ]);
        },
    );
});

describe("chunkMessages with a tool search", () => {
    it("keeps the output with its call", () => {
        const messages = [
            { type: "message" },
            { type: "message" },
            { type: "tool_search_call", call_id: "c" },
            { type: "message" },
            { type: "tool_search_output", call_id: "c" },
        ];
        const chunks = chunkMessages({
            messages,
            maxTokens: 3,
            countTokens: (text) => text.split("\n").length,
        });

        expect(chunks.map(({ start }) => start)).toEqual([0, 2]);
    });
});
