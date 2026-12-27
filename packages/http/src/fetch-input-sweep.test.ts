import { describe, expect, it } from "vitest";
import * as fetchTopic from "./topics/fetch.topic.js";
import {
    createFetchClient,
    createTokenHook,
    readBodyBytes,
    ResponseBodyError,
} from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return, resolve,
 * or fail with an error its JSDoc documents. Every argument is frozen so a
 * mutation fails too.
 *
 * A new export needs one entry in `sweeps`; the first test fails until it has
 * one.
 */

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "__proto__",
    "//",
    "http://",
    "%",
    "?#",
    ":id",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "\r\n",
];
const awkwardNumbers = [0, -0, -1, 0.5, Number.NaN, Infinity, 1e300];

const answer = async () => Response.json(1);

/** Settles a call and refuses an error that is not a documented one. */
async function expectDocumented(run: () => unknown): Promise<void> {
    try {
        await run();
    } catch (error) {
        const isDocumented =
            error instanceof RangeError ||
            ResponseBodyError.is(error) ||
            // `fetch` and `Headers` refuse such a value themselves.
            (error instanceof TypeError && error.message !== "");
        expect(isDocumented, String(error)).toBe(true);
    }
}

const sweeps: Record<string, () => Promise<void>> = {
    async createFetchClient() {
        const api = createFetchClient({ fetch: answer });
        const based = createFetchClient({
            base: "https://a.com",
            fetch: answer,
        });
        for (const text of awkwardTexts) {
            for (const request of [
                { path: text },
                { method: text },
                { query: { [text]: text } },
                { headers: { a: text } },
                { method: "POST", json: text },
                { method: "POST", body: text },
                { path: "/:id", pathParameters: { id: text } },
            ]) {
                await expectDocumented(() => api(Object.freeze(request)));
                await expectDocumented(() => based(Object.freeze(request)));
            }
        }
        for (const value of awkwardNumbers) {
            for (const name of [
                "timeout",
                "totalTimeout",
                "maximumAttempts",
                "baseDelay",
                "maximumDelay",
                "maximumRetryAfter",
                "maximumSize",
            ]) {
                const settings = Object.freeze({ [name]: value });
                await expectDocumented(() =>
                    createFetchClient({ fetch: answer, ...settings })({}),
                );
            }
        }
    },
    async createTokenHook() {
        for (const text of awkwardTexts) {
            const api = createFetchClient({
                hooks: [createTokenHook({ getToken: () => text })],
                fetch: answer,
            });
            await expectDocumented(() => api({ path: "https://a.com" }));
        }
    },
    async readBodyBytes() {
        for (const text of awkwardTexts) {
            await expectDocumented(() =>
                readBodyBytes(Object.freeze({ body: new Response(text) })),
            );
        }
        for (const maximumSize of awkwardNumbers) {
            await expectDocumented(() =>
                readBodyBytes(
                    Object.freeze({ body: new Response("ab"), maximumSize }),
                ),
            );
        }
    },
    async ResponseBodyError() {
        for (const value of [undefined, null, 1, "", {}, ...awkwardTexts]) {
            await expectDocumented(() => ResponseBodyError.is(value));
        }
    },
};

describe("input sweep", () => {
    it("has a sweep for every export", () => {
        expect(Object.keys(sweeps).sort()).toEqual(
            Object.keys(fetchTopic).sort(),
        );
    });

    it.each(Object.keys(sweeps))(
        "%s returns or fails as documented",
        async (name) => {
            await sweeps[name]!();
        },
    );
});
