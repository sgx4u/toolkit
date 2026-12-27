import { describe, expect, it } from "vitest";
import { isGitBranchName } from "./is-git-branch-name.js";

describe("isGitBranchName", () => {
    it.each([
        "main",
        "feature/login",
        "task/git-T-001",
        "release/v1.2.3",
        "dependabot/npm_and_yarn/semver-7.8.6",
        "fix/#12",
        "café",
        "@",
        "a@b",
        "head",
        "a/-b",
        "x.locky",
    ])("accepts %j", (name) => {
        expect(isGitBranchName(name)).toBe(true);
    });

    it.each([
        "",
        "HEAD",
        "-delete",
        "--force",
        "/a",
        "a/",
        "a//b",
        "a.",
        ".a",
        "a/.b",
        "a..b",
        "a@{1}",
        "a b",
        "a\tb",
        "a\nb",
        "a\u007Fb",
        "a~1",
        "a^",
        "a:b",
        "a?",
        "a*",
        "a[0]",
        "a\\b",
        "x.lock",
        "x.lock/y",
    ])("refuses %j", (name) => {
        expect(isGitBranchName(name)).toBe(false);
    });
});
