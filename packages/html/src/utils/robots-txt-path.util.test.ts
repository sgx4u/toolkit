import { describe, expect, it } from "vitest";
import {
    normalizeRobotsTxtPath,
    normalizeRobotsTxtRulePath,
} from "./robots-txt-path.util.js";

describe("normalizeRobotsTxtPath", () => {
    it.each([
        ["/%62%61%7A%7e", "/baz~"],
        ["/%2f%aa", "/%2F%AA"],
        ["/ツ á", "/%E3%83%84%20%C3%A1"],
        ["/\"'<>\\^`{|}", "/%22%27%3C%3E%5C%5E%60%7B%7C%7D"],
        ["/:?#[]@!$&()*+,;=-._~", "/:?#[]@!$&()*+,;=-._~"],
        ["/100%/%g1/%", "/100%/%g1/%"],
        ["/\uD800", "/%EF%BF%BD"],
        ["/😀", "/%F0%9F%98%80"],
    ])("spells %j as %j", (path, expected) => {
        expect(normalizeRobotsTxtPath(path)).toBe(expected);
    });
});

describe("normalizeRobotsTxtRulePath", () => {
    it("keeps only a final $ as the anchor", () => {
        expect(normalizeRobotsTxtRulePath("/$a*$$")).toBe("/%24a*%24$");
        expect(normalizeRobotsTxtRulePath("/a")).toBe("/a");
    });
});
