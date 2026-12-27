import { describe, expect, it } from "vitest";
import { readErrorBody } from "./error-body.util.js";

const error = { message: "no" };

describe("readErrorBody", () => {
    it.each([
        ["a parsed body", { error }, undefined],
        ["body text", JSON.stringify({ error }), undefined],
        [
            "text after words",
            `got status: 429. ${JSON.stringify({ error })}`,
            undefined,
        ],
        ["an array", [{ error }], undefined],
        [
            "a status and a message",
            { status: 429, message: '{"error":{"message":"no"}}' },
            429,
        ],
        [
            "a body under error",
            { status: 529, error: { type: "error", error } },
            529,
        ],
    ])("reads %s", (_, value, status) => {
        expect(readErrorBody(value)).toMatchObject({ error, status });
    });

    it.each([
        null,
        4,
        {},
        "plain words",
        "broken {",
        { message: "Connection error." },
        [[[[[{ error }]]]]],
    ])("gives undefined for %j", (value) => {
        expect(readErrorBody(value)).toBeUndefined();
    });
});
