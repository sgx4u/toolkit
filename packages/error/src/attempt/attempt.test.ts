import { describe, expect, it } from "vitest";
import { attempt } from "./attempt.js";

describe("attempt", () => {
    it("gives the value of a call", () => {
        expect(attempt(() => JSON.parse('{"id":1}') as unknown)).toEqual({
            ok: true,
            value: { id: 1 },
        });
    });

    it("turns anything thrown into an error", () => {
        const result = attempt(() => {
            throw "boom";
        });
        expect(result).toEqual({ ok: false, error: new Error("boom") });
    });

    it("throws on the thrown value itself, also a revoked proxy", () => {
        const { proxy, revoke } = Proxy.revocable({}, {});
        revoke();
        let caught: unknown;
        try {
            attempt({
                run: () => {
                    throw proxy;
                },
                errorClasses: [TypeError],
            });
        } catch (error) {
            caught = error;
        }
        expect(caught === proxy).toBe(true);
    });

    it("does not catch a rejection", async () => {
        const error = new Error("late");
        const result = attempt(() => Promise.reject(error));
        expect(result.ok).toBe(true);
        await expect(result.ok && result.value).rejects.toBe(error);
    });

    it("catches only the listed classes", () => {
        const result = attempt({
            run: () => JSON.parse("{") as unknown,
            errorClasses: [SyntaxError, RangeError],
        });
        expect(!result.ok && result.error).toBeInstanceOf(SyntaxError);
        expect(attempt({ run: () => 1, errorClasses: [SyntaxError] })).toEqual({
            ok: true,
            value: 1,
        });
    });

    it("throws the rest on, unchanged", () => {
        const bug = new TypeError("typo");
        const run = (): never => {
            throw bug;
        };
        expect(() => attempt({ run, errorClasses: [SyntaxError] })).toThrow(
            bug,
        );
        expect(() => attempt({ run, errorClasses: [] })).toThrow(bug);
    });
});
