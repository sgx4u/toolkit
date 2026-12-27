import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LogEntryType } from "../types/log-entry.type.js";
import { createLogger } from "./create-logger.js";
import type { CreateLoggerArgumentsType } from "./create-logger.type.js";

/** A logger with the lines and entries it wrote. */
function createTest(options: CreateLoggerArgumentsType = {}) {
    const lines: string[] = [];
    const entries: LogEntryType[] = [];
    const logger = createLogger({
        write: (line, entry) => {
            lines.push(line);
            entries.push(entry);
        },
        ...options,
    });

    return { logger, lines, entries };
}

beforeEach(() => {
    vi.useFakeTimers({ now: Date.UTC(2026, 0, 31, 9, 30) });
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe("createLogger", () => {
    it("writes a JSON line with the fields of every source", () => {
        const { logger, lines } = createTest({
            fields: { service: "shop", region: "eu" },
            getFields: () => ({ requestId: "a1" }),
        });
        logger
            .child({ region: "in", job: "mail" })
            .info("Order saved", { orderId: 7 });

        expect(lines).toEqual([
            '{"time":"2026-01-31T09:30:00.000Z","level":"info","message":"Order saved","service":"shop","region":"in","job":"mail","requestId":"a1","orderId":7}',
        ]);
    });

    it("lets a line replace getFields, and getFields the base fields", () => {
        const { logger, entries } = createTest({
            fields: { a: "base", b: "base", c: "base" },
            getFields: () => ({ b: "getFields", c: "getFields" }),
        });
        logger.info("x", { c: "line" });
        logger.child({ a: "child" });
        logger.info("x");

        expect(entries.map(({ fields }) => fields)).toEqual([
            { a: "base", b: "getFields", c: "line" },
            { a: "base", b: "getFields", c: "getFields" },
        ]);
    });

    it("keeps the value before an undefined one, whatever gave it", () => {
        const { logger, entries } = createTest({
            fields: { a: "base", b: "base" },
            getFields: () => ({ b: undefined, c: "getFields" }),
        });
        const values = { a: undefined, c: undefined, d: undefined };
        logger.info("x", values);
        logger.child(values).info("x");

        expect(entries.map(({ fields }) => fields)).toEqual([
            { a: "base", b: "base", c: "getFields" },
            { a: "base", b: "base", c: "getFields" },
        ]);
        expect(values).toStrictEqual({
            a: undefined,
            c: undefined,
            d: undefined,
        });
    });

    it("hides secrets in every field and in the message", () => {
        const { logger, lines, entries } = createTest({
            fields: { apiKey: "base-secret" },
            redaction: { keys: ["licence"] },
        });
        logger
            .child({ token: "child-secret" })
            .warn(
                "Cannot reach postgres://ada:url-secret@db.example.com/shop",
                {
                    licence: "own-secret",
                    headers: new Headers({ authorization: "header-secret" }),
                    error: new Error("https://ada:error-secret@example.com"),
                    email: "ada@example.com",
                },
            );

        expect(lines[0]).not.toContain("-secret");
        expect(lines[0]).toContain("ada@example.com");
        expect(entries[0]!.fields).toMatchObject({
            apiKey: "[REDACTED]",
            token: "[REDACTED]",
            licence: "[REDACTED]",
            headers: { authorization: "[REDACTED]" },
        });
    });

    it("hides personal data on request, and nothing on request", () => {
        const personal = createTest({
            redaction: { kinds: ["email"] },
        });
        personal.logger.info(
            "Mail to ada@example.com from https://ada:hunter2@example.com",
        );
        expect(personal.entries[0]!.message).toBe(
            "Mail to [REDACTED] from https://ada:[REDACTED]@example.com",
        );

        const open = createTest({ redaction: false });
        open.logger.info("a", {
            password: "x",
            map: new Map([["id", 1n]]),
            error: new Error("down"),
            request: new Request("https://example.com", {
                headers: { authorization: "x" },
            }),
            response: new Response(null, { headers: { "set-cookie": "x" } }),
        });
        expect(open.entries[0]!.fields).toEqual({
            password: "x",
            map: { id: "1" },
            error: {
                name: "Error",
                message: "down",
                stack: expect.stringContaining("Error: down"),
            },
            request: {
                method: "GET",
                url: "https://example.com/",
                headers: { authorization: "x" },
            },
            response: {
                url: "",
                status: 200,
                headers: { "set-cookie": "x" },
            },
        });
    });

    it("hides a token in a text, and a named value on request", () => {
        const text = "Bearer abcdef0123456789abcdef, password: hunter2";
        const redactions = [{}, { kinds: ["namedSecret"] }] as const;
        const messages = redactions.map((redaction) => {
            const { logger, entries } = createTest({ redaction });
            logger.info(text);

            return entries[0]!.message;
        });
        expect(messages).toEqual([
            "Bearer [REDACTED], password: hunter2",
            "Bearer [REDACTED], password: [REDACTED]",
        ]);
    });

    it("hides the numbers of the countries it is given", () => {
        const { logger, entries } = createTest({
            redaction: { phoneCountries: ["IN"], nationalIdCountries: ["BR"] },
        });
        logger.info("Call 98765 43210", { note: "CPF 123.456.789-09" });

        expect(entries[0]).toMatchObject({
            message: "Call [REDACTED]",
            fields: { note: "CPF [REDACTED]" },
        });
    });

    it("hides what getFields gives and what a detector finds", () => {
        const find = (text: string) =>
            text.startsWith("ticket") ? [{ start: 7, end: text.length }] : [];
        const { logger, entries } = createTest({
            getFields: () => ({ token: "secret", note: "ticket 42" }),
            redaction: { detectors: [{ kind: "ticket", find }] },
        });
        logger.info("ticket 43");

        expect(entries[0]).toMatchObject({
            message: "ticket [REDACTED]",
            fields: { token: "[REDACTED]", note: "ticket [REDACTED]" },
        });
    });

    it("throws what a detector throws outside a line, and tells it in one", () => {
        const error = new Error("broken");
        let isBroken = false;
        const find = () => {
            if (isBroken) throw error;

            return [];
        };
        const onError = vi.fn();
        const options = {
            redaction: { detectors: [{ kind: "x", find }] },
            onError,
        };
        const { logger, lines } = createTest(options);
        isBroken = true;

        expect(() => createLogger({ ...options, fields: { a: "b" } })).toThrow(
            error,
        );
        expect(() => logger.child({ a: "b" })).toThrow(error);
        logger.info("a");
        expect(lines).toEqual([]);
        expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    });

    it("cuts data past 100 levels, or 500 without redaction", () => {
        for (const [redaction, limit] of [
            [{}, 100],
            [false, 500],
        ] as const) {
            const { logger, lines } = createTest({ redaction });
            let value: unknown = 1;
            for (let level = 1; level < limit; level += 1) value = { value };
            logger.info("a", { value });
            logger.info("a", { value: { value } });

            expect(lines[0]).not.toContain("[Too deep]");
            expect(lines[1]).toContain("[Too deep]");
        }
    });

    it("writes an object that holds itself once for a line", () => {
        const { logger, entries } = createTest();
        const node: Record<string, unknown> = { id: 1 };
        node["self"] = node;
        logger.info("a", { before: node, after: node });

        expect(entries[0]!.fields).toEqual({
            before: { id: 1, self: "[Circular]" },
            after: "[Circular]",
        });
    });

    it("hides secrets in the error that it prints by default", () => {
        const print = vi
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        const error = Object.assign(new Error("https://a:hunter2@x.io"), {
            config: { headers: { Authorization: "Bearer abc" }, id: "X42" },
        });
        const write = () => {
            throw error;
        };
        createLogger({ write, redaction: { keys: ["id"] } }).info("a");
        createLogger({ write, redaction: false }).info("a");

        expect(print).toHaveBeenCalledTimes(2);
        expect(print.mock.calls[0]![0]).toEqual({
            name: "Error",
            message: "https://a:[REDACTED]@x.io",
            stack: expect.stringContaining("Error: https://a:[REDACTED]@x.io"),
            config: {
                headers: { Authorization: "[REDACTED]" },
                id: "[REDACTED]",
            },
        });
        expect(print.mock.calls[1]![0]).toBe(error);
    });

    it("prints the error of a detector that fails, with secrets hidden", () => {
        const print = vi
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        const find = () => {
            throw Object.assign(new Error("broken"), { token: "abc", id: 1 });
        };
        createLogger({
            redaction: { keys: ["id"], detectors: [{ kind: "x", find }] },
        }).info("a");

        expect(print).toHaveBeenCalledOnce();
        expect(print.mock.calls[0]![0]).toMatchObject({
            message: "broken",
            token: "[REDACTED]",
            id: "[REDACTED]",
        });
    });

    it("lets isEnabled throw what the level function throws", () => {
        const error = new Error("no settings");
        const { logger } = createTest({
            level: () => {
                throw error;
            },
        });
        expect(() => logger.isEnabled("info")).toThrow(error);
    });

    it("keeps personal data unless asked", () => {
        const note = "ada@example.com, +91 98765 43210, CPF 123.456.789-09";
        for (const redaction of [
            {},
            { phoneCountries: [], nationalIdCountries: [] },
        ]) {
            const { logger, entries } = createTest({ redaction });
            logger.info(note, { note });
            expect(entries[0]).toMatchObject({
                message: note,
                fields: { note },
            });
        }
    });

    it("keeps an error with its stack and cause", () => {
        const { logger, entries } = createTest();
        logger.error(
            "Payment failed",
            new TypeError("down", { cause: new Error("reset") }),
        );
        logger.error("Payment failed", { error: new RangeError("low") });

        expect(entries[0]!.fields["error"]).toMatchObject({
            name: "TypeError",
            message: "down",
            stack: expect.stringContaining("TypeError: down"),
            cause: { message: "reset" },
        });
        expect(entries[1]!.fields["error"]).toMatchObject({
            name: "RangeError",
        });
    });

    it("takes an error as the message", async () => {
        const error = new TypeError("down at https://ada:hunter2@x.io");
        for (const [redaction, message] of [
            [{}, "down at https://ada:[REDACTED]@x.io"],
            [false, "down at https://ada:hunter2@x.io"],
        ] as const) {
            const { logger, entries } = createTest({
                redaction,
                getFields: () => ({ error: "getFields" }),
            });
            await Promise.reject(error).catch(logger.error);
            logger.error(error, { id: 1, error: undefined });
            logger.error(error, { error: "own" });

            const written = {
                name: "TypeError",
                message,
                stack: expect.stringContaining(`TypeError: ${message}`),
            };
            expect(entries.map((entry) => entry.message)).toEqual([
                message,
                message,
                message,
            ]);
            expect(entries.map(({ fields }) => fields)).toEqual([
                { error: written },
                { error: written, id: 1 },
                { error: "own" },
            ]);
        }
    });

    it.each([
        [
            { status: 401, token: "abc" },
            "Error",
            { status: 401, token: "[REDACTED]" },
        ],
        [{ message: "expired" }, "expired", { message: "expired" }],
        [{ message: 5 }, "Error", { message: 5 }],
        [404, "404", 404],
        [null, "null", null],
        [undefined, "undefined", undefined],
    ])(
        "keeps the rejection %j in the field error",
        async (reason, message, error) => {
            const { logger, entries } = createTest();
            await Promise.reject(reason).catch(logger.error);

            expect(entries).toEqual([
                expect.objectContaining({
                    message,
                    fields: { error },
                }),
            ]);
        },
    );

    it("takes fields of an interface, a class and a map", () => {
        // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
        interface User {
            id: number;
        }
        class Job {
            name = "mail";
        }
        const user: User = { id: 7 };
        for (const redaction of [{}, false] as const) {
            const { logger, entries } = createTest({
                redaction,
                fields: user,
                getFields: () => new Job(),
            });
            logger
                .child(new Map([["a", 1]]))
                .info("x", new Headers({ accept: "text/html" }));

            expect(entries[0]!.fields).toEqual({
                id: 7,
                name: "mail",
                a: 1,
                accept: "text/html",
            });
        }
    });

    it("writes a list or a single value as the field value", () => {
        for (const redaction of [{}, false] as const) {
            const { logger, entries } = createTest({ redaction });
            logger.info("x", new URL("https://a.io/x"));
            logger.info("x", { toJSON: () => 5 });
            logger.child([1, 2]).info("x", new Date(0));
            logger.child(new Set(["a"])).info("x");
            logger.info("x", null as unknown as object);

            expect(entries.map(({ fields }) => fields)).toEqual([
                { value: "https://a.io/x" },
                { value: 5 },
                { value: "1970-01-01T00:00:00.000Z" },
                { value: ["a"] },
                {},
            ]);
        }
    });

    it("writes values that JSON does not hold", () => {
        const { logger, lines } = createTest();
        const loop: Record<string, unknown> = { id: 10n };
        loop["self"] = loop;
        logger.info("a", {
            loop,
            tags: new Set(["x"]),
            at: new Date(0),
            none: undefined,
        });

        expect(JSON.parse(lines[0]!)).toMatchObject({
            loop: { id: "10", self: "[Circular]" },
            tags: ["x"],
            at: "1970-01-01T00:00:00.000Z",
        });
    });

    it("writes from its level on, also one that changes", () => {
        const { logger, entries } = createTest({ level: "warn" });
        const getFields = vi.fn();
        logger.info("no");
        logger.warn("yes");
        logger.fatal("yes");
        expect(entries.map(({ level }) => level)).toEqual(["warn", "fatal"]);
        expect(logger.isEnabled("debug")).toBe(false);

        let level: "silent" | "trace" = "silent";
        const changing = createTest({ level: () => level, getFields });
        changing.logger.fatal("no");
        expect(getFields).not.toHaveBeenCalled();
        level = "trace";
        const { trace } = changing.logger.child({});
        trace("yes");
        expect(changing.lines).toHaveLength(1);
    });

    it("refuses an unknown level, and reads one from a function as info", () => {
        expect(() => createLogger({ level: "verbose" as "info" })).toThrow(
            "createLogger: level must be one of trace, debug, info, warn, error, fatal, silent, received verbose",
        );
        const { logger, lines } = createTest({
            level: () => "verbose" as "info",
        });
        logger.debug("no");
        logger.info("yes");
        expect(lines).toHaveLength(1);
    });

    it("never throws and says why a line is lost", () => {
        const errors: unknown[] = [];
        const fail = (): never => {
            throw new Error("full");
        };
        for (const part of [
            { write: fail },
            { format: fail },
            { getFields: fail },
            { level: fail },
        ]) {
            createLogger({
                write: () => undefined,
                onError: (error) => errors.push(error),
                ...part,
            }).info("a");
        }
        expect(errors).toHaveLength(4);
        expect(() =>
            createLogger({ write: fail, onError: fail }).info("a"),
        ).not.toThrow();
    });

    it("deals with a write and an onError whose promise rejects", async () => {
        const error = new Error("offline");
        const errors: unknown[] = [];
        // Not a `vi.fn`, which would handle the rejection itself. Vitest fails
        // the run when one stays unhandled.
        const onError = (reason: unknown) => {
            errors.push(reason);

            return Promise.reject(new Error("also offline"));
        };
        createLogger({ write: () => Promise.reject(error), onError }).info("a");
        await vi.waitFor(() => {
            expect(errors).toEqual([error]);
        });
    });

    it("runs a query that starts when it is waited for", async () => {
        const start = vi.fn((done: () => void) => {
            done();
        });
        createLogger({ write: () => ({ then: start }) }).info("a");
        await vi.waitFor(() => {
            expect(start).toHaveBeenCalledOnce();
        });
    });

    it("writes to the console by default", () => {
        const spies = (["debug", "info", "warn", "error"] as const).map(
            (name) =>
                vi.spyOn(console, name).mockImplementation(() => undefined),
        );
        const logger = createLogger({ level: "trace" });
        logger.trace("a");
        logger.debug("a");
        logger.info("a");
        logger.warn("a");
        logger.error("a");
        logger.fatal("a");
        expect(spies.map((spy) => spy.mock.calls.length)).toEqual([2, 1, 1, 2]);

        createLogger({
            write: () => {
                throw new Error("full");
            },
        }).info("a");
        expect(spies[3]).toHaveBeenCalledTimes(3);
    });
});
