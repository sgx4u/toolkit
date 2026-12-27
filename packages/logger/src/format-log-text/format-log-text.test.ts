import { describe, expect, it } from "vitest";
import { formatLogText } from "./format-log-text.js";

const entry = {
    time: new Date("2026-01-31T09:30:05.007Z"),
    level: "warn",
    message: "Slow",
    fields: {},
} as const;

describe("formatLogText", () => {
    it("writes the fields as logfmt and objects as JSON", () => {
        expect(formatLogText(entry)).toBe("09:30:05.007 WARN  Slow");
        expect(
            formatLogText({
                ...entry,
                fields: { ms: 12.5, name: "a b", ok: false, none: null },
            }),
        ).toBe('09:30:05.007 WARN  Slow ms=12.5 name="a b" ok=false none=');
        expect(formatLogText({ ...entry, fields: { a: { b: 1 } } })).toBe(
            String.raw`09:30:05.007 WARN  Slow a="{\"b\":1}"`,
        );
    });

    it("writes true as a bare name and keeps a name that logfmt cannot hold", () => {
        expect(
            formatLogText({
                ...entry,
                fields: { ok: true, "user\tname": "Ada", 'a="b': 1, "": 2 },
            }),
        ).toBe("09:30:05.007 WARN  Slow ok user_name=Ada a_b=1 _=2");
    });

    it("puts the stack of an error on its own lines", () => {
        const error = {
            name: "Error",
            message: "down",
            stack: "Error: down\n    at pay (shop.js:1:2)",
            cause: { name: "Error", message: "reset", stack: "Error: reset" },
        };
        expect(formatLogText({ ...entry, fields: { error } })).toBe(
            [
                String.raw`09:30:05.007 WARN  Slow error="{\"name\":\"Error\",\"message\":\"down\",\"cause\":{\"name\":\"Error\",\"message\":\"reset\"}}"`,
                "    Error: down",
                "    at pay (shop.js:1:2)",
                "    Caused by: Error: reset",
            ].join("\n"),
        );
    });

    it("keeps a cause that is not an error", () => {
        const error = { name: "Error", message: "", stack: "Error" };
        for (const cause of [null, "reset", { code: 5 }]) {
            const written = JSON.stringify({
                name: "Error",
                message: "",
                cause,
            });
            expect(
                formatLogText({
                    ...entry,
                    fields: { error: { ...error, cause } },
                }),
            ).toBe(
                `09:30:05.007 WARN  Slow error=${JSON.stringify(written)}\n    Error`,
            );
        }
    });

    it("keeps the stack field of an object that is not an error", () => {
        for (const service of [
            { name: "shop", stack: "node" },
            { message: "up", stack: "node" },
            { name: "shop", message: "up", stack: 3 },
        ]) {
            expect(formatLogText({ ...entry, fields: { service } })).toBe(
                `09:30:05.007 WARN  Slow service=${JSON.stringify(JSON.stringify(service))}`,
            );
        }
    });

    it("escapes control characters in a stack", () => {
        const error = { name: "Error", message: "", stack: "a\u001B[2J\r\nb" };
        expect(formatLogText({ ...entry, fields: { error } })).toBe(
            String.raw`09:30:05.007 WARN  Slow error="{\"name\":\"Error\",\"message\":\"\"}"
    a\u001b[2J
    b`,
        );
    });

    it("escapes what could fake a line or move the cursor", () => {
        expect(
            formatLogText({
                ...entry,
                message: "a\n09:30 INFO b\u001B[2J\u007F\u2028",
            }),
        ).toBe(
            String.raw`09:30:05.007 WARN  a\n09:30 INFO b\u001b[2J\u007f\u2028`,
        );
        expect(
            formatLogText({
                ...entry,
                fields: { agent: "a\n\u001B[2J", "b\u009B": "\u2028" },
            }),
        ).toBe(
            String.raw`09:30:05.007 WARN  Slow agent="a\n\u001b[2J" b\u009b=\u2028`,
        );
    });

    it.each([
        ["trace", 90, "TRACE"],
        ["debug", 36, "DEBUG"],
        ["info", 32, "INFO "],
        ["warn", 33, "WARN "],
        ["error", 31, "ERROR"],
        ["fatal", 31, "FATAL"],
    ] as const)("colors the level %s", (level, code, name) => {
        expect(formatLogText({ ...entry, level, isColored: true })).toBe(
            `09:30:05.007 \u001B[${code}m${name}\u001B[39m Slow`,
        );
    });
});
