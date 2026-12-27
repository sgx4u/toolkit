import { describe, expect, expectTypeOf, it } from "vitest";
import { attempt } from "../attempt/attempt.js";
import { createErrorClass } from "./create-error-class.js";

describe("createErrorClass", () => {
    const NotFoundError = createErrorClass<{ id: string }>({
        name: "NotFoundError",
        code: "NOT_FOUND",
    });

    it("makes errors with the name, code, details and cause", () => {
        const cause = new Error("low");
        const error = new NotFoundError("No user", {
            details: { id: "7" },
            cause,
        });
        expect(error).toBeInstanceOf(NotFoundError);
        expect(error).toBeInstanceOf(Error);
        expect(String(error)).toBe("NotFoundError: No user");
        expect(error.stack).toMatch(/^NotFoundError: No user/);
        expect(error).toMatchObject({
            code: "NOT_FOUND",
            details: { id: "7" },
            cause,
        });
        expect(NotFoundError.name).toBe("NotFoundError");
        expectTypeOf(error.details).toEqualTypeOf<{ id: string }>();
    });

    it("needs no options without details", () => {
        const Plain = createErrorClass({ name: "Plain", code: "P" });
        const error = new Plain("x");
        expect(error.details).toBeUndefined();
        expect("cause" in error).toBe(false);
        expect("cause" in new Plain("x", {})).toBe(false);
        expect(new Plain("x", { cause: 0 }).cause).toBe(0);
    });

    it("refuses missing details at compile time", () => {
        // @ts-expect-error The details are required when they have a type.
        expect(new NotFoundError("x").details).toBeUndefined();
    });

    it("tells classes apart by the type of their code", () => {
        const Missing = createErrorClass({ name: "Missing", code: "MISSING" });
        const Conflict = createErrorClass<{ id: string }, "CONFLICT">({
            name: "Conflict",
            code: "CONFLICT",
        });
        const Locked = createErrorClass<{ id: string }, "LOCKED">({
            name: "Locked",
            code: "LOCKED",
        });
        const describeFailure = (error: Error): string => {
            const result = attempt({
                run: () => {
                    throw error;
                },
                errorClasses: [Missing, Conflict, Locked],
            });
            if (result.ok) return "none";
            expectTypeOf(result.error.code).toEqualTypeOf<
                "MISSING" | "CONFLICT" | "LOCKED"
            >();
            if (Missing.is(result.error)) return "missing";
            if (Conflict.is(result.error)) return result.error.details.id;

            return `${result.error.message} ${result.error.details.id}`;
        };
        expect(describeFailure(new Missing("x"))).toBe("missing");
        expect(
            describeFailure(new Conflict("x", { details: { id: "7" } })),
        ).toBe("7");
        expect(describeFailure(new Locked("x", { details: { id: "8" } }))).toBe(
            "x 8",
        );
        // With only the details named, the code is any text.
        expectTypeOf(
            new NotFoundError("x", { details: { id: "7" } }).code,
        ).toEqualTypeOf<string>();
    });

    it("guards by name and code", () => {
        const Other = createErrorClass({
            name: "NotFoundError",
            code: "OTHER",
        });
        expect(
            NotFoundError.is(new NotFoundError("x", { details: { id: "1" } })),
        ).toBe(true);
        expect(NotFoundError.is(new Other("x"))).toBe(false);
        const Renamed = createErrorClass({
            name: "MissingError",
            code: "NOT_FOUND",
        });
        expect(NotFoundError.is(new Renamed("x"))).toBe(false);
        expect(
            NotFoundError.is({ name: "NotFoundError", code: "NOT_FOUND" }),
        ).toBe(false);
        expect(NotFoundError.is(undefined)).toBe(false);
    });

    it("knows an error of another realm", () => {
        // Such an error is not `instanceof Error`, only tagged as one.
        const foreign = {
            [Symbol.toStringTag]: "Error",
            name: "NotFoundError",
            code: "NOT_FOUND",
        };
        expect(NotFoundError.is(foreign)).toBe(true);
    });
});
