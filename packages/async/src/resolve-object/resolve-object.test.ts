import { describe, expect, expectTypeOf, it } from "vitest";
import { resolveObject } from "./resolve-object.js";

describe("resolveObject", () => {
    it("resolves every value and keeps plain ones", async () => {
        const result = await resolveObject({
            user: Promise.resolve("Ann"),
            count: 2,
        });

        expect(result).toEqual({ user: "Ann", count: 2 });
        expectTypeOf(result).toEqualTypeOf<{ user: string; count: number }>();
    });

    it("rejects with the first failure", async () => {
        const error = new Error("down");

        await expect(
            resolveObject({
                slow: new Promise(() => undefined),
                bad: Promise.reject(error),
            }),
        ).rejects.toBe(error);
    });

    it("keeps a key named __proto__ as an ordinary key", async () => {
        const result = await resolveObject(
            JSON.parse('{"__proto__": 1}') as Record<string, unknown>,
        );

        expect(Object.keys(result)).toEqual(["__proto__"]);
    });

    it("does not take an array by type", () => {
        const takeArray = (): unknown =>
            // @ts-expect-error -- An array would come back as a plain object.
            resolveObject([1, Promise.resolve(2)]);

        expectTypeOf(takeArray).toBeFunction();
    });

    it("resolves an empty object", async () => {
        await expect(resolveObject({})).resolves.toEqual({});
    });

    it("takes an object typed as an interface", async () => {
        // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- An interface has no index signature, which is what this tests.
        interface JobsType {
            a: Promise<number>;
        }
        const jobs: JobsType = { a: Promise.resolve(1) };

        await expect(resolveObject(jobs)).resolves.toEqual({ a: 1 });
    });
});
