import { describe, expect, it } from "vitest";
import { removeBom } from "./remove-bom.util.js";

describe("removeBom", () => {
    it("drops a byte order mark only at the start", () => {
        expect(removeBom("\uFEFF{}")).toBe("{}");
        expect(removeBom("{\uFEFF}")).toBe("{\uFEFF}");
        expect(removeBom("")).toBe("");
    });
});
