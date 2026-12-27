import { describe, expect, it } from "vitest";
import { truncateMessagesToTokens } from "./truncate-messages-to-tokens.js";

const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;
const countChars = (text: string): number => text.length;

type Message = { role: string; content: string };

const history: Message[] = [
    { role: "system", content: "Be brief." },
    { role: "user", content: "One two three" },
    { role: "assistant", content: "Four five" },
    { role: "user", content: "Six seven" },
];

describe("truncateMessagesToTokens", () => {
    it("returns a history that fits as the same objects", () => {
        const kept = truncateMessagesToTokens({
            messages: history,
            maxTokens: 20,
            countTokens: countWords,
        });

        expect(kept).toEqual(history);
        expect(kept[0]).toBe(history[0]);
    });

    it("keeps the leading system messages and the newest run", () => {
        expect(
            truncateMessagesToTokens({
                messages: history,
                maxTokens: 6,
                countTokens: countWords,
            }),
        ).toEqual([history[0], history[2], history[3]]);
    });

    it("counts overhead and a custom text", () => {
        const messages = [
            { role: "user", parts: ["aa"] },
            { role: "user", parts: ["bbbb"] },
        ];

        expect(
            truncateMessagesToTokens({
                messages,
                maxTokens: 6,
                countTokens: countChars,
                toText: (message) => message.parts.join(""),
                overheadTokens: 1,
                separator: "",
            }),
        ).toEqual([messages[1]]);
    });

    it("keeps a tool result with the call it answers", () => {
        const messages: Message[] = [
            { role: "user", content: "Weather?" },
            { role: "assistant", content: "Call" },
            { role: "tool", content: "Sun" },
            { role: "user", content: "Thanks" },
        ];

        expect(
            truncateMessagesToTokens({
                messages,
                maxTokens: 13,
                countTokens: countChars,
                separator: "",
                canStartRun: (message) => message.role !== "tool",
            }).map((message) => message.role),
        ).toEqual(["assistant", "tool", "user"]);
    });

    it("throws when the system messages do not fit", () => {
        expect(() =>
            truncateMessagesToTokens({
                messages: history,
                maxTokens: 1,
                countTokens: countWords,
            }),
        ).toThrow(
            new RangeError(
                "truncateMessagesToTokens: maxTokens must be at least the token count of the system messages, received 1",
            ),
        );
    });

    it("throws when the last message does not fit", () => {
        expect(() =>
            truncateMessagesToTokens({
                messages: [
                    { role: "user", content: "Hi" },
                    { role: "user", content: "A very long last message" },
                ],
                maxTokens: 2,
                countTokens: countWords,
            }),
        ).toThrow(
            new RangeError(
                "truncateMessagesToTokens: maxTokens must be at least the token count of the last message with the messages kept with it, received 2",
            ),
        );
    });

    it("throws a RangeError for a bad overheadTokens", () => {
        expect(() =>
            truncateMessagesToTokens({
                messages: history,
                maxTokens: 20,
                overheadTokens: -1,
            }),
        ).toThrow(
            new RangeError(
                "truncateMessagesToTokens: overheadTokens must be a non-negative integer, received -1",
            ),
        );
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() =>
            truncateMessagesToTokens({ messages: history, maxTokens: 0 }),
        ).toThrow(
            new RangeError(
                "truncateMessagesToTokens: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("matches a brute-force suffix on random histories", () => {
        let matched = 0;
        for (let seed = 1; seed <= 40; seed += 1) {
            const messages = randomHistory(seed);
            const maxTokens = 8 + (seed % 7);
            let kept: Message[] | undefined;
            try {
                kept = truncateMessagesToTokens({
                    messages,
                    maxTokens,
                    countTokens: countChars,
                    separator: "",
                    canStartRun: (message) => message.role !== "tool",
                });
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
                continue;
            }
            expect(kept).toEqual(bruteForce(messages, maxTokens, countChars));
            matched += 1;
        }
        expect(matched).toBeGreaterThan(20);
    });

    it("keeps a leading developer message", () => {
        const messages = [
            { role: "developer", content: "Rules" },
            { role: "user", content: "one two three" },
            { role: "user", content: "four" },
        ];

        expect(
            truncateMessagesToTokens({
                messages,
                maxTokens: 2,
                countTokens: countWords,
            }),
        ).toEqual([messages[0], messages[2]]);
    });

    it("keeps a tool_result block with its tool_use", () => {
        const messages = [
            { role: "user", content: "What is the weather in Pune?" },
            { role: "assistant", content: [{ type: "tool_use" }] },
            { role: "user", content: [{ type: "tool_result" }] },
            { role: "assistant", content: "Sunny." },
        ];
        const keep = (maxTokens: number): object[] =>
            truncateMessagesToTokens<object>({
                messages,
                maxTokens,
                countTokens: () => 0,
                overheadTokens: 1,
            });

        expect(keep(3)).toEqual(messages.slice(1));
        expect(keep(2)).toEqual(messages.slice(3));
    });

    it("keeps parallel function calls with all of their outputs", () => {
        const messages = [
            { role: "user", content: "Weather in Pune and Delhi?" },
            { type: "function_call", call_id: "a" },
            { type: "function_call", call_id: "b" },
            { type: "function_call_output", call_id: "a" },
            { type: "function_call_output", call_id: "b" },
            { role: "assistant", content: "Both sunny." },
        ];
        const keep = (maxTokens: number): object[] =>
            truncateMessagesToTokens<object>({
                messages,
                maxTokens,
                countTokens: () => 0,
                overheadTokens: 1,
            });

        expect(keep(5)).toEqual(messages.slice(1));
        expect(keep(4)).toEqual(messages.slice(5));
    });

    it("does not start the kept run at a tool result by default", () => {
        const messages = [
            { role: "system", content: "Rules." },
            { role: "user", content: "Weather?" },
            { role: "assistant", content: "Calling." },
            { role: "tool", content: "Sunny." },
        ];
        const countTokens = (text: string) => text.length;

        expect(
            truncateMessagesToTokens({ messages, maxTokens: 22, countTokens }),
        ).toEqual([messages[0], messages[2], messages[3]]);
        expect(() =>
            truncateMessagesToTokens({ messages, maxTokens: 14, countTokens }),
        ).toThrow(RangeError);
    });
});

/** Builds a short history from a seed. */
function randomHistory(seed: number): Message[] {
    const messages: Message[] = [{ role: "system", content: "Sys" }];
    let state = seed;
    const next = (): number => {
        state = (state * 1664525 + 1013904223) >>> 0;

        return state;
    };
    const count = 3 + (next() % 5);
    for (let index = 0; index < count; index += 1) {
        const kind = next() % 4;
        if (kind === 0) {
            messages.push({
                role: "assistant",
                content: "C".repeat(1 + (next() % 4)),
            });
            messages.push({
                role: "tool",
                content: "T".repeat(1 + (next() % 3)),
            });
        } else {
            messages.push({
                role: kind === 1 ? "user" : "assistant",
                content: "M".repeat(1 + (next() % 5)),
            });
        }
    }

    return messages;
}

/** The longest legal suffix a caller would keep, found by trying every start. */
function bruteForce(
    messages: Message[],
    maxTokens: number,
    countTokens: (text: string) => number,
): Message[] {
    const system = messages.filter(
        (message, index) =>
            message.role === "system" &&
            messages.slice(0, index).every((item) => item.role === "system"),
    );
    const count = (kept: Message[]): number =>
        kept.length === 0
            ? 0
            : countTokens(kept.map((message) => message.content).join(""));
    let best = system;
    for (let start = system.length; start < messages.length; start += 1) {
        if (messages[start]!.role === "tool") continue;
        const candidate = [...system, ...messages.slice(start)];
        if (count(candidate) <= maxTokens) {
            best = candidate;
            break;
        }
    }

    return best;
}

describe("truncateMessagesToTokens with calls that are answered later", () => {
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
                truncateMessagesToTokens<object>({
                    messages,
                    maxTokens,
                    countTokens: countItems,
                });

            expect(() => run(kept - 1)).toThrow(RangeError);
            expect(run(kept)).toEqual(messages.slice(-kept));
        },
    );

    it("starts at any item when an output has no call in the history", () => {
        const messages = [user, note, user, out("gone")];

        expect(
            truncateMessagesToTokens<object>({
                messages,
                maxTokens: 2,
                countTokens: countItems,
            }),
        ).toEqual(messages.slice(2));
    });
});

describe("truncateMessagesToTokens with a tool search", () => {
    it("keeps the output with its call", () => {
        const messages = [
            { type: "message" },
            { type: "tool_search_call", call_id: "c" },
            { type: "tool_search_output", call_id: "c" },
        ];
        expect(() =>
            truncateMessagesToTokens({
                messages,
                maxTokens: 1,
                countTokens: (text) => text.split("\n").length,
            }),
        ).toThrow(RangeError);
    });
});
