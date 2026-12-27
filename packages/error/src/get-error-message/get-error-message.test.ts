import { describe, expect, it } from "vitest";
import { getErrorMessage } from "./get-error-message.js";

describe("getErrorMessage", () => {
    it.each([
        [new Error("Boom"), "Boom"],
        [new RangeError(""), "RangeError"],
        [Object.assign(new Error(""), { name: "" }), "Unknown error"],
        ["Disk full", "Disk full"],
        [{ message: "No access" }, "No access"],
        [{ error: "Bad token" }, "Bad token"],
        [{ error: { message: "Token expired" } }, "Token expired"],
        [
            { message: "email is required", error: "Bad Request" },
            "email is required",
        ],
        [{ message: ["a", "b"], error: "Bad Request" }, "a; b"],
        [{ message: [], error: "Bad Request" }, "Bad Request"],
        [{ message: [{ id: 1 }], error: "Bad Request" }, "Bad Request"],
        [{ status: 500 }, '{"status":500}'],
        [{ status: 401, token: "abc" }, '{"status":401}'],
        ["", "Unknown error"],
        [undefined, "undefined"],
        [null, "null"],
        [42, "42"],
        [10n, "10"],
        [Symbol("s"), "Symbol(s)"],
        [() => 1, "function"],
        [{ toJSON: () => undefined }, "undefined"],
    ])("reads %o", (value, message) => {
        expect(getErrorMessage(value)).toBe(message);
    });

    it("reads the first inner error when the message is empty", () => {
        // What Node throws when nothing listens on any address of a host.
        const refused = new Error("connect ECONNREFUSED ::1:5432");
        const other = new Error("connect ECONNREFUSED 127.0.0.1:5432");
        const error = new AggregateError([refused, other], "");
        expect(getErrorMessage(error)).toBe("connect ECONNREFUSED ::1:5432");
        expect(getErrorMessage(new AggregateError([refused], "All"))).toBe(
            "All",
        );
        expect(getErrorMessage(new AggregateError([], ""))).toBe(
            "AggregateError",
        );
        expect(getErrorMessage(new AggregateError([new Error("")], ""))).toBe(
            "AggregateError",
        );
    });

    it("shortens a huge value", () => {
        expect(getErrorMessage({ data: "x".repeat(5000) })).toHaveLength(1001);
        // A text of exactly 1000 characters is whole.
        const data = "x".repeat(989);
        expect(getErrorMessage({ data })).toBe(`{"data":"${data}"}`);
    });

    it("does not throw on a revoked proxy or a throwing getter", () => {
        const { proxy, revoke } = Proxy.revocable([], {});
        revoke();
        expect(getErrorMessage(proxy)).toBe('"[Unreadable]"');
        expect(getErrorMessage({ message: proxy })).toBe(
            '{"message":"[Unreadable]"}',
        );
        const broken = {
            get message(): string {
                throw new Error("no");
            },
        };
        expect(getErrorMessage(broken)).toBe("{}");
    });

    it("returns a long text whole", () => {
        const text = "x".repeat(5000);
        expect(getErrorMessage(text)).toBe(text);
    });

    it("does not cut an emoji in half", () => {
        const data = `${"x".repeat(990)}😀`;
        expect(getErrorMessage({ data })).toBe(`{"data":"${"x".repeat(990)}…`);
    });

    it.each([
        [{ error: "invalid_grant", error_description: "Bad code" }, "Bad code"],
        [{ error: "invalid_grant", error_description: "" }, "invalid_grant"],
        [{ message: "Boom", error_description: "Other" }, "Boom"],
        [{ title: "Not Found", detail: "No such user" }, "No such user"],
        [{ title: "Not Found", status: 404 }, "Not Found"],
        [{ errors: [{ message: "Field x is missing" }] }, "Field x is missing"],
        [{ message: "Boom", detail: "Other" }, "Boom"],
        [{ error: "Boom", title: "Other" }, "Boom"],
        [{ detail: [], errors: [] }, '{"detail":[],"errors":[]}'],
    ])("reads the body %o", (value, message) => {
        expect(getErrorMessage(value)).toBe(message);
    });

    it("does not print a stack", () => {
        const stack = "Error: x\n    at run (/srv/app.js:1:2)";
        expect(getErrorMessage({ stack, status: 500 })).toBe('{"status":500}');
    });
});
