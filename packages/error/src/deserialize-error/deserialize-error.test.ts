import { describe, expect, it } from "vitest";
import { createErrorClass } from "../create-error-class/create-error-class.js";
import { serializeError } from "../serialize-error/serialize-error.js";
import { deserializeError } from "./deserialize-error.js";

/** The error after a trip through JSON. */
function travel(error: unknown): Error | undefined {
    return deserializeError(JSON.parse(JSON.stringify(serializeError(error))));
}

describe("deserializeError", () => {
    it("rebuilds the class, code, cause and properties", () => {
        const cause = Object.assign(new RangeError("low"), { code: "R" });
        const error = travel(
            Object.assign(new TypeError("Bad", { cause }), { status: 400 }),
        );
        expect(error).toBeInstanceOf(TypeError);
        expect(error).toMatchObject({ message: "Bad", status: 400 });
        expect(error?.cause).toBeInstanceOf(RangeError);
        expect(error?.cause).toMatchObject({ code: "R" });
        expect(Object.keys(error!)).toEqual(["status"]);
    });

    it.each([
        EvalError,
        RangeError,
        ReferenceError,
        SyntaxError,
        TypeError,
        URIError,
    ])("rebuilds the class %o", (ErrorClass) => {
        expect(travel(new ErrorClass("x"))).toBeInstanceOf(ErrorClass);
    });

    it("rebuilds aggregated errors", () => {
        const error = travel(new AggregateError([new Error("a"), "b"], "All"));
        expect(error).toBeInstanceOf(AggregateError);
        expect((error as AggregateError).errors).toEqual([new Error("a"), "b"]);
    });

    it("gives an `AggregateError` for a list of errors, whatever the name", () => {
        const error = travel(
            Object.assign(new TypeError("x"), { errors: [new Error("a")] }),
        );
        expect(error).toBeInstanceOf(AggregateError);
        expect(error?.name).toBe("TypeError");
    });

    it("rebuilds both errors of a `SuppressedError`", () => {
        // What `using` throws, built by hand because Node 22 has no such class.
        const thrown = Object.assign(new Error("suppressed"), {
            name: "SuppressedError",
            error: new TypeError("close failed"),
            suppressed: new RangeError("query failed"),
        });
        const error = travel(thrown) as typeof thrown;
        expect(error.name).toBe("SuppressedError");
        expect(error.error).toBeInstanceOf(TypeError);
        expect(error.error.message).toBe("close failed");
        expect(error.suppressed).toBeInstanceOf(RangeError);
        expect(error.suppressed.message).toBe("query failed");
        expect(Object.keys(error)).toEqual([]);
        expect(serializeError(error)).toStrictEqual(serializeError(thrown));
    });

    it("keeps the other properties of a `SuppressedError` as data", () => {
        const details = { name: "Ann", message: "hello" };
        const data = { name: "SuppressedError", message: "x", details };
        expect(deserializeError(data)).toHaveProperty("details", details);
        expect((deserializeError(data) as unknown as typeof data).details).toBe(
            details,
        );
    });

    it("keeps the `error` of any other error as data", () => {
        const body = { name: "AuthError", message: "no" };
        const data = { name: "Error", message: "x", error: body };
        expect(deserializeError(data)).toHaveProperty("error", body);
    });

    it("keeps an own name, which the guard of the class knows", () => {
        const NotFound = createErrorClass({ name: "NotFound", code: "NF" });
        const error = travel(new NotFound("gone"));
        expect(error?.name).toBe("NotFound");
        expect(NotFound.is(error)).toBe(true);
        expect(serializeError(error)).toStrictEqual(
            serializeError(new NotFound("gone")),
        );
    });

    it("takes the stack of the data, or writes a short one", () => {
        const error = deserializeError({
            name: "Error",
            message: "x",
            stack: "s",
        });
        expect(error?.stack).toBe("s");
        // Not enumerable, as on any error.
        expect(Object.keys(error!)).toEqual([]);
        expect(deserializeError({ name: "Error", message: "x" })?.stack).toBe(
            "Error: x",
        );
    });

    it.each([
        undefined,
        null,
        "Error",
        1,
        {},
        { name: "Error" },
        { message: "x" },
        { name: 1, message: "x" },
    ])("gives undefined for %o", (data) => {
        expect(deserializeError(data)).toBeUndefined();
    });

    it("skips keys that would change the error itself", () => {
        const error = deserializeError(
            JSON.parse(
                '{"name":"Error","message":"x","toString":1,"valueOf":1,"constructor":1,"__proto__":{"a":1}}',
            ),
        );
        expect(String(error)).toBe("Error: x");
        expect(error?.constructor).toBe(Error);
        expect(Object.keys(error!)).toEqual([]);
    });

    it("does not change the data", () => {
        const data = {
            name: "TypeError",
            message: "x",
            cause: { name: "Error", message: "y" },
            errors: [{ name: "Error", message: "z" }],
        };
        const before = structuredClone(data);
        deserializeError(data);
        expect(data).toStrictEqual(before);
    });

    it("leaves a cycle as the data it is", () => {
        const data: Record<string, unknown> = { name: "Error", message: "x" };
        data.cause = data;
        data.errors = [data, data];
        const error = deserializeError(data) as AggregateError;
        expect(error.cause).toBe(data);
        expect(error.errors).toEqual([data, data]);
    });

    it("survives very deep data", () => {
        let data: object = { name: "Error", message: "root" };
        for (let index = 0; index < 20_000; index += 1) {
            data = { name: "Error", message: "x", cause: data };
        }
        expect(deserializeError(data)).toBeInstanceOf(Error);
    });

    it("keeps errors that are not a list", () => {
        const errors = { email: { message: "required" } };
        const error = Object.assign(new Error("Invalid"), {
            name: "ValidationError",
            errors,
        });
        const data: unknown = JSON.parse(JSON.stringify(serializeError(error)));
        expect(deserializeError(data)).toMatchObject({ errors });
    });

    it("rebuilds 500 levels of causes and keeps the rest as data", () => {
        let data: Record<string, unknown> = { name: "Error", message: "leaf" };
        for (let index = 0; index < 502; index += 1) {
            data = { name: "Error", message: "up", cause: data };
        }
        let cause: unknown = deserializeError(data);
        let count = 0;
        while (cause instanceof Error) {
            count += 1;
            cause = cause.cause;
        }
        // The error itself and 500 levels of causes.
        expect(count).toBe(501);
        expect(cause).toHaveProperty("name", "Error");
    });

    it("rebuilds 10,000 errors and keeps the rest as data", () => {
        const errors = Array.from({ length: 10_001 }, () => ({
            name: "Error",
            message: "x",
        }));
        const error = deserializeError({
            name: "AggregateError",
            message: "all",
            errors,
        }) as AggregateError;
        const rebuilt = error.errors.filter((item) => item instanceof Error);
        // The outer error is one of the 10,000.
        expect(rebuilt).toHaveLength(9_999);
        expect(error.errors).toHaveLength(10_001);
    });
});
