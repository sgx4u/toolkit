import { describe, expect, it } from "vitest";
import { createResponseError, isEventStream } from "./response.util.js";

describe("isEventStream", () => {
    it.each([
        ["text/event-stream", true],
        ["Text/Event-Stream ; charset=utf-8", true],
        ["text/event-streams", false],
        ["text/plain", false],
    ])("reads %s", (type, expected) => {
        const response = new Response(null, {
            headers: { "content-type": type },
        });
        expect(isEventStream(response)).toBe(expected);
    });
});

describe("createResponseError", () => {
    it("carries the status and the response", () => {
        const response = new Response(null, { status: 404 });
        const error = createResponseError({
            functionName: "caller",
            response,
        });
        expect(error).toBeInstanceOf(Error);
        expect(error).toMatchObject({ status: 404, response });
    });
});
