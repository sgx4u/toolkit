import { describe, expect, expectTypeOf, it } from "vitest";
import { createErrorClass } from "../create-error-class/create-error-class.js";
import { isErrorWithCode } from "../is-error-with-code/is-error-with-code.js";
import { findCause } from "./find-cause.js";

describe("findCause", () => {
    const driver = Object.assign(new TypeError("duplicate key"), {
        code: "23505",
    });
    const failed = new Error("Query failed", { cause: driver });

    it("finds by class, the error itself included", () => {
        expect(findCause({ error: failed, match: TypeError })).toBe(driver);
        expect(findCause({ error: failed, match: Error })).toBe(failed);
        expect(findCause({ error: failed, match: RangeError })).toBeUndefined();
    });

    it("finds by the class `Error` only what is an error", () => {
        const inner = new Error("low");
        const error = { status: 500, cause: inner };
        expect(findCause({ error, match: Error })).toBe(inner);
        expect(findCause({ error: "x", match: Error })).toBeUndefined();
    });

    it("finds by a test", () => {
        expect(
            findCause({
                error: failed,
                match: (cause) =>
                    isErrorWithCode(cause) && cause.code === "23505",
            }),
        ).toBe(driver);
        expect(
            findCause({
                error: failed,
                match: function isText(cause: unknown): cause is string {
                    return typeof cause === "string";
                },
            }),
        ).toBeUndefined();
    });

    it("throws what the test throws", () => {
        const problem = new Error("no");
        const match = (): boolean => {
            throw problem;
        };
        expect(() => findCause({ error: failed, match })).toThrow(problem);
    });

    it("calls the test with the cause only", () => {
        const hasCode = (cause: unknown, code = "23505"): boolean =>
            isErrorWithCode(cause) && cause.code === code;
        expect(findCause({ error: failed, match: hasCode })).toBe(driver);
    });

    it("finds by a class of your own and by its guard", () => {
        const DbError = createErrorClass({ name: "DbError", code: "DB" });
        const inner = new DbError("down");
        const outer = new Error("x", { cause: inner });
        expect(findCause({ error: outer, match: DbError })).toBe(inner);
        expect(findCause({ error: outer, match: DbError.is })).toBe(inner);
    });

    it("gives the type of the class or of the guard", () => {
        const error: unknown = failed;

        expectTypeOf(findCause({ error, match: Error })).toEqualTypeOf<
            Error | undefined
        >();
        expectTypeOf(findCause({ error, match: EvalError })).toEqualTypeOf<
            EvalError | undefined
        >();
        expectTypeOf(findCause({ error, match: RangeError })).toEqualTypeOf<
            RangeError | undefined
        >();
        expectTypeOf(findCause({ error, match: ReferenceError })).toEqualTypeOf<
            ReferenceError | undefined
        >();
        expectTypeOf(findCause({ error, match: SyntaxError })).toEqualTypeOf<
            SyntaxError | undefined
        >();
        expectTypeOf(findCause({ error, match: TypeError })).toEqualTypeOf<
            TypeError | undefined
        >();
        expectTypeOf(findCause({ error, match: URIError })).toEqualTypeOf<
            URIError | undefined
        >();
        expectTypeOf(findCause({ error, match: AggregateError })).toEqualTypeOf<
            AggregateError | undefined
        >();

        class HttpError extends Error {
            status = 500;
        }
        expectTypeOf(findCause({ error, match: HttpError })).toEqualTypeOf<
            HttpError | undefined
        >();

        const DbError = createErrorClass<{ table: string }>({
            name: "DbError",
            code: "DB",
        });
        const byClass = findCause({ error, match: DbError });
        expectTypeOf(byClass?.details).toEqualTypeOf<
            { table: string } | undefined
        >();
        const byClassGuard = findCause({ error, match: DbError.is });
        expectTypeOf(byClassGuard?.details).toEqualTypeOf<
            { table: string } | undefined
        >();

        expectTypeOf(
            findCause({ error, match: isErrorWithCode })?.code,
        ).toEqualTypeOf<string | number | undefined>();
        expectTypeOf(
            findCause({ error, match: (cause) => cause === driver }),
        ).toEqualTypeOf<unknown>();
        expectTypeOf(
            findCause({
                error,
                match: (cause) => {
                    expectTypeOf(cause).toEqualTypeOf<unknown>();
                    return false;
                },
            }),
        ).toEqualTypeOf<unknown>();
    });

    it("refuses a class that is no error at compile time", () => {
        class Other {
            id = 1;
        }
        expect(() =>
            // @ts-expect-error A class must be `Error` or extend it.
            findCause({ error: new Error("x"), match: Other }),
        ).toThrow(TypeError);
    });
});
