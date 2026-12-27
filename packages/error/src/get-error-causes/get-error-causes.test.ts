import { describe, expect, it } from "vitest";
import { getErrorCauses } from "./get-error-causes.js";

describe("getErrorCauses", () => {
    it("lists the outer error first", () => {
        const root = new Error("root");
        const middle = new Error("middle", { cause: root });
        const outer = new Error("outer", { cause: middle });
        expect(getErrorCauses(outer)).toEqual([outer, middle, root]);
    });

    it("keeps a cause that is no error", () => {
        const error = new Error("x", { cause: "why" });
        expect(getErrorCauses(error)).toEqual([error, "why"]);
    });

    it("stops at a cycle", () => {
        const first = new Error("a");
        const second = new Error("b", { cause: first });
        first.cause = second;
        expect(getErrorCauses(first)).toEqual([first, second]);
    });

    it("stops after 100 items", () => {
        const endless = (): object => ({
            get cause() {
                return endless();
            },
        });
        expect(getErrorCauses(endless())).toHaveLength(100);
    });

    it("gives nothing for no error", () => {
        expect(getErrorCauses(undefined)).toEqual([]);
        expect(getErrorCauses(null)).toEqual([]);
    });
});
