import { describe, expect, it } from "vitest";
import { applyPatch } from "./apply-patch.util.js";

describe("applyPatch", () => {
    it("applies a patch and takes it back", () => {
        const patch = "@@ -1 +1 @@\n-a\n+b\n";
        expect(applyPatch({ text: "a\n", patch, isReversed: false })).toEqual({
            applied: true,
            text: "b\n",
        });
        expect(applyPatch({ text: "b\n", patch, isReversed: true })).toEqual({
            applied: true,
            text: "a\n",
        });
    });
});
