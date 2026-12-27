import { describe, expect, it } from "vitest";
import { isErrorValue, readProperty, setProperty } from "./value.util.js";

describe("value util", () => {
    it("knows an error and reads safely", () => {
        expect(isErrorValue(new TypeError("x"))).toBe(true);
        expect(isErrorValue({ message: "x" })).toBe(false);
        expect(readProperty(null, "code")).toBeUndefined();
        expect(readProperty({ code: 1 }, "code")).toBe(1);
    });

    it("sets a `__proto__` key as an ordinary property", () => {
        const target = {};
        setProperty(target, "__proto__", 1, true);
        expect(Object.keys(target)).toEqual(["__proto__"]);
        expect(Object.getPrototypeOf(target)).toBe(Object.prototype);
    });
});
