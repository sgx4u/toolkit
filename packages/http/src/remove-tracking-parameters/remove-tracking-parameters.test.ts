import { describe, expect, it } from "vitest";
import { removeTrackingParameters } from "./remove-tracking-parameters.js";

describe("removeTrackingParameters", () => {
    it.each([
        [
            "https://a.com/p?q=a%20b&utm_source=n&UTM_Medium=e&fbclid=1#h",
            "https://a.com/p?q=a%20b#h",
        ],
        ["?gclid=1", ""],
        ["/a?msclkid=1&mc_eid=2&x=1", "/a?x=1"],
        ["/a?utm%5Fsource=1", "/a"],
        ["/a?q=1&&b", "/a?q=1&&b"],
        ["/a#?utm_source=1", "/a#?utm_source=1"],
        ["not a url", "not a url"],
    ])("cleans %j", (url, expected) => {
        expect(removeTrackingParameters(url)).toBe(expected);
    });

    it("removes extra names", () => {
        expect(
            removeTrackingParameters({
                url: "/a?Ref=1&utm_x=2&id=3",
                extraParameters: ["ref"],
            }),
        ).toBe("/a?id=3");
    });
});
