// eslint-disable-next-line no-restricted-imports -- only a Node context makes another realm here
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { isPlainObject } from "./is-plain-object.js";

describe("isPlainObject", () => {
    it.each([{}, { a: 1 }, Object.create(null) as object])(
        "accepts %o",
        (value) => {
            expect(isPlainObject(value)).toBe(true);
        },
    );

    it.each([[[1]], [new Date()], [new Map()], [null], [1], ["a"]])(
        "rejects %o",
        (value) => {
            expect(isPlainObject(value)).toBe(false);
        },
    );

    it("rejects an object made in another realm", () => {
        expect(isPlainObject(runInNewContext("({ a: 1 })"))).toBe(false);
    });
});
