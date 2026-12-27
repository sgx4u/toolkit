import { describe, expect, it } from "vitest";
import { toJsonData } from "./json.util.js";

describe("toJsonData", () => {
    it("copies data without secrets", () => {
        expect(
            toJsonData({ size: 1n, password: "x", pwd: "y", cwd: "/" }),
        ).toStrictEqual({ size: "1", cwd: "/" });
        expect(toJsonData(undefined)).toBeUndefined();
        const itself = {
            id: 1,
            toJSON(): unknown {
                return this;
            },
        };
        expect(toJsonData(itself)).toStrictEqual({ id: 1 });
    });
});
