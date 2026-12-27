import { describe, expect, it } from "vitest";
import { formatError } from "./format-error.js";

describe("formatError", () => {
    it("writes the chain with codes", () => {
        const cause = Object.assign(new Error("reset"), { code: "ECONNRESET" });
        expect(formatError(new Error("Could not save", { cause }))).toBe(
            "Error: Could not save\nCaused by: Error: reset [ECONNRESET]",
        );
    });

    it("writes aggregated errors indented, and a cause that is no error", () => {
        const error = new AggregateError(
            [new Error("a", { cause: "why" }), new TypeError("")],
            "All failed",
        );
        expect(formatError(error)).toBe(
            "AggregateError: All failed\n    Error 1 of 2: Error: a\n    Caused by: why\n    Error 2 of 2: TypeError",
        );
    });

    it("writes the frames of each stack when asked", () => {
        const error = new Error("first\nat the second line");
        error.stack = "Error: first\nat the second line\n    at run (a.js:1:1)";
        expect(formatError(error, { includeStack: true })).toBe(
            "Error: first\nat the second line\n    at run (a.js:1:1)",
        );
        error.stack = "run@a.js:1:1\n@a.js:2:2\n";
        expect(formatError(error, { includeStack: true })).toContain(
            "\n    run@a.js:1:1\n    @a.js:2:2",
        );
    });

    it("writes the stack made for a value that is no error, when asked", () => {
        const text = formatError("boom", { includeStack: true });
        expect(text).toMatch(/^Error: boom\n {4}at /);
    });

    it("ends a cycle and takes any value", () => {
        const error = new Error("x");
        error.cause = error;
        expect(formatError(error)).toBe("Error: x\nCaused by: [Circular]");
        expect(formatError("boom")).toBe("Error: boom");
    });

    it("writes a long text whole, with its lines indented", () => {
        const text = "x".repeat(5000);
        expect(formatError(new Error("a", { cause: text }))).toBe(
            `Error: a\nCaused by: ${text}`,
        );
        const error = new AggregateError(
            [text, new Error("b", { cause: "one\ntwo" })],
            "All",
        );
        expect(formatError(error)).toBe(
            `AggregateError: All\n    Error 1 of 2: ${text}\n    Error 2 of 2: Error: b\n    Caused by: one\n    two`,
        );
    });

    it("indents every line of the message of an aggregated error", () => {
        const error = new AggregateError([new Error("one\ntwo")], "All");
        expect(formatError(error)).toBe(
            "AggregateError: All\n    Error 1 of 1: Error: one\n    two",
        );
    });

    it("cuts an object that is no error after 1000 characters", () => {
        const cause = { data: "x".repeat(5000) };
        expect(formatError(new Error("a", { cause }))).toBe(
            `Error: a\nCaused by: {"data":"${"x".repeat(991)}…`,
        );
    });

    it.each(["app", "load", "main"])(
        "keeps every frame of a stack without a header, message %s",
        (message) => {
            const error = new Error(message);
            error.stack =
                "loadUser@http://x.test/app.js:1:1\nmain@http://x.test/app.js:2:2";
            expect(formatError(error, { includeStack: true })).toBe(
                `Error: ${message}\n    loadUser@http://x.test/app.js:1:1\n    main@http://x.test/app.js:2:2`,
            );
        },
    );

    it("drops a header that has no name", () => {
        const error = new Error("mail a@b.test");
        error.stack = "mail a@b.test\n    at run (a.js:1:1)";
        expect(formatError(error, { includeStack: true })).toBe(
            "Error: mail a@b.test\n    at run (a.js:1:1)",
        );
    });

    it("drops the header of a message that was changed later", () => {
        const error = new Error("Order 1: mail a@b.test");
        error.stack = "Error: mail a@b.test\n    at run (a.js:1:1)";
        expect(formatError(error, { includeStack: true })).toBe(
            "Error: Order 1: mail a@b.test\n    at run (a.js:1:1)",
        );
    });

    it("writes frames once when the message holds another stack", () => {
        const inner = "Error: low\n    at read (b.js:1:1)";
        const error = new Error(inner);
        error.stack = `Error: ${inner}\n    at run (a.js:1:1)`;
        expect(formatError(error, { includeStack: true })).toBe(
            `Error: ${inner}\n    at run (a.js:1:1)`,
        );
    });

    it("reads a stack with very many blank lines in time", () => {
        const error = new Error("changed later");
        error.stack = `Error: a${"\n".repeat(200_000)}b\n    at run (a.js:1:1)`;
        const started = performance.now();
        expect(formatError(error, { includeStack: true })).toBe(
            "Error: changed later\n    at run (a.js:1:1)",
        );
        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("does not print the stack of a plain object", () => {
        const stack = "Error: Boom\n    at run (/srv/app.js:1:2)";
        expect(formatError({ message: "Boom", stack })).not.toContain("/srv");
    });

    it("writes aggregated errors nested six deep", () => {
        let error: Error = new Error("leaf");
        for (let index = 0; index < 6; index += 1) {
            error = new AggregateError([error], `g${index}`);
        }
        expect(formatError(error)).toContain("Error: leaf");
    });

    it("marks aggregated errors past the depth limit", () => {
        let error: Error = new AggregateError(
            [new Error("a"), new Error("b")],
            "all",
        );
        for (let index = 0; index < 10; index += 1) {
            error = new Error("up", { cause: error });
        }
        expect(formatError(error)).toContain(
            "    Error 1 of 2: [Truncated]\n    Error 2 of 2: [Truncated]",
        );
    });

    it("writes the list of errors of an error that is no aggregate", () => {
        const error = Object.assign(new Error("Invalid"), {
            name: "ValidationError",
            errors: [{ path: "email" }],
            status: 400,
        });
        expect(formatError(error)).toBe(
            'ValidationError: Invalid\n    Error 1 of 1: {"path":"email"}',
        );
    });

    it("leaves out a cause that only repeats the message", () => {
        expect(formatError({ status: 500 })).toBe('Error: {"status":500}');
        expect(formatError({ data: "x".repeat(5000) })).not.toContain("Caused");
        expect(formatError(new Error("x", { cause: "x" }))).toBe("Error: x");
        // This cause says more than the message.
        expect(formatError({ message: "Boom", status: 500 })).toBe(
            'Error: Boom\nCaused by: {"message":"Boom","status":500}',
        );
        // An error with the same message has a name of its own.
        const cause = new TypeError("x");
        expect(formatError(new Error("x", { cause }))).toBe(
            "Error: x\nCaused by: TypeError: x",
        );
    });

    /** What `using` throws, built by hand because Node 22 has no such class. */
    function createSuppressedError(error: unknown, suppressed: unknown): Error {
        return Object.assign(new Error("suppressed"), {
            name: "SuppressedError",
            error,
            suppressed,
        });
    }

    it("writes both errors of a `SuppressedError`, also nested", () => {
        const query = Object.assign(new Error("query failed"), { code: "Q" });
        const inner = createSuppressedError(new Error("close failed"), query);
        expect(formatError(createSuppressedError("flush failed", inner))).toBe(
            [
                "SuppressedError: suppressed",
                "    Error 1 of 2: flush failed",
                "    Error 2 of 2: SuppressedError: suppressed",
                "        Error 1 of 2: Error: close failed",
                "        Error 2 of 2: Error: query failed [Q]",
            ].join("\n"),
        );
    });

    it("writes the one error of a `SuppressedError` that has no other", () => {
        const error = createSuppressedError(new Error("close"), undefined);
        expect(formatError(error)).toBe(
            "SuppressedError: suppressed\n    Error 1 of 1: Error: close",
        );
    });

    it("does not write the `error` of any other error", () => {
        const error = Object.assign(new Error("Refused"), { error: "body" });
        expect(formatError(error)).toBe("Error: Refused");
    });

    it("writes a cause without a name or a message as JSON", () => {
        const cause = { name: "Ann" };
        expect(formatError(new Error("x", { cause }))).toBe(
            'Error: x\nCaused by: {"name":"Ann"}',
        );
    });

    it("writes no line for a cause of null", () => {
        const error = new Error("x", { cause: null });
        expect(formatError(error)).toBe("Error: x");
    });

    it("writes only a text or number code", () => {
        const body = { name: "AuthError", message: "no", code: null };
        expect(formatError(body)).toBe("Error: no\nCaused by: AuthError: no");
        expect(formatError({ ...body, code: 0 })).toBe(
            "Error: no\nCaused by: AuthError: no [0]",
        );
    });
});
