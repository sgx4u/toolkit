import { parseDocument } from "yaml";
import { describe, expect, it } from "vitest";
import { hasAnchorOrAlias } from "./yaml-anchors.util.js";

describe("hasAnchorOrAlias", () => {
    it.each([
        ["a: &x 1\n"],
        ["a: &x [1]\nb: *x\n"],
        ["a: &x {k: v}\nb:\n    <<: *x\n"],
        ["<<: {k: v}\n"],
    ])("finds an anchor, alias or merge key in %j", (text) => {
        expect(hasAnchorOrAlias(parseDocument(text))).toBe(true);
    });

    it.each([["a: 1\nb: [x, y]\n"], ['"<<": v\n'], ["a: '&x *y'\n"], [""]])(
        "finds none in %j",
        (text) => {
            expect(hasAnchorOrAlias(parseDocument(text))).toBe(false);
        },
    );
});
