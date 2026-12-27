import { describe, expect, it } from "vitest";
import { headersToObject } from "./headers-to-object.js";

describe("headersToObject", () => {
    it("keeps every Set-Cookie value of a Headers object", () => {
        const headers = new Headers({ "Content-Type": "text/plain" });
        headers.append(
            "Set-Cookie",
            "a=1; Expires=Thu, 26 Nov 2026 22:00:00 GMT",
        );
        headers.append("Set-Cookie", "b=2");

        expect(headersToObject(headers)).toEqual({
            "content-type": "text/plain",
            "set-cookie": ["a=1; Expires=Thu, 26 Nov 2026 22:00:00 GMT", "b=2"],
        });
    });

    it("keeps one Set-Cookie value in a list", () => {
        expect(headersToObject({ "set-cookie": "a=1" })).toEqual({
            "set-cookie": ["a=1"],
        });
    });

    it("joins names that differ in case and copies lists", () => {
        const list = ["1"];
        const result = headersToObject({ A: list, a: "2", b: undefined });

        expect(result).toEqual({ a: ["1", "2"] });
        expect(list).toEqual(["1"]);
    });

    it("reads pairs and a Map, with any name", () => {
        expect(headersToObject(new Map([["__proto__", "x"]]))).toEqual(
            Object.fromEntries([["__proto__", "x"]]),
        );
        expect(headersToObject([])).toEqual({});
    });
});
