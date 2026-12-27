import { describe, expect, it } from "vitest";
import { createGitWebLink } from "./create-git-web-link.js";
import type { GitWebTargetType } from "./create-git-web-link.type.js";

const urls = {
    github: "git@github.com:sgx4u/toolkit.git",
    gitlab: "https://gitlab.com/group/sub/app.git",
    bitbucket: "git@bitbucket.org:team/app.git",
};

describe("createGitWebLink", () => {
    it.each([
        [urls.github, "https://github.com/sgx4u/toolkit"],
        [urls.gitlab, "https://gitlab.com/group/sub/app"],
        ["git+https://github.com/a/b.git", "https://github.com/a/b"],
        ["ssh://git@ssh.github.com:443/a/b.git", "https://github.com/a/b"],
        ["https://token@github.com/a/b.git", "https://github.com/a/b"],
    ])("gives the page of %s", (url, link) => {
        expect(createGitWebLink({ url })).toBe(link);
    });

    it.each([
        [
            { kind: "file", reference: "main", path: "src/a.ts" },
            "https://github.com/sgx4u/toolkit/blob/main/src/a.ts",
            "https://gitlab.com/group/sub/app/-/blob/main/src/a.ts",
            "https://bitbucket.org/team/app/src/main/src/a.ts",
        ],
        [
            {
                kind: "file",
                reference: "main",
                path: "a.ts",
                startLine: 3,
                endLine: 9,
            },
            "https://github.com/sgx4u/toolkit/blob/main/a.ts#L3-L9",
            "https://gitlab.com/group/sub/app/-/blob/main/a.ts#L3-9",
            "https://bitbucket.org/team/app/src/main/a.ts#lines-3:9",
        ],
        [
            {
                kind: "file",
                reference: "main",
                path: "README.md",
                startLine: 3,
            },
            "https://github.com/sgx4u/toolkit/blob/main/README.md?plain=1#L3",
            "https://gitlab.com/group/sub/app/-/blob/main/README.md?plain=1#L3",
            "https://bitbucket.org/team/app/src/main/README.md#lines-3",
        ],
        [
            { kind: "folder", reference: "feature/x", path: "/src/" },
            "https://github.com/sgx4u/toolkit/tree/feature/x/src",
            "https://gitlab.com/group/sub/app/-/tree/feature/x/src",
            "https://bitbucket.org/team/app/src/feature%2Fx/src/",
        ],
        [
            { kind: "folder", reference: "main" },
            "https://github.com/sgx4u/toolkit/tree/main",
            "https://gitlab.com/group/sub/app/-/tree/main",
            "https://bitbucket.org/team/app/src/main",
        ],
        [
            { kind: "commit", commit: "ab12" },
            "https://github.com/sgx4u/toolkit/commit/ab12",
            "https://gitlab.com/group/sub/app/-/commit/ab12",
            "https://bitbucket.org/team/app/commits/ab12",
        ],
        [
            { kind: "compare", from: "v1", to: "feature/x" },
            "https://github.com/sgx4u/toolkit/compare/v1...feature/x",
            "https://gitlab.com/group/sub/app/-/compare/v1...feature/x",
            "https://bitbucket.org/team/app/branches/compare/feature%2Fx%0Dv1",
        ],
        [
            { kind: "pullRequest", number: 12 },
            "https://github.com/sgx4u/toolkit/pull/12",
            "https://gitlab.com/group/sub/app/-/merge_requests/12",
            "https://bitbucket.org/team/app/pull-requests/12",
        ],
        [
            { kind: "issue", number: 7 },
            "https://github.com/sgx4u/toolkit/issues/7",
            "https://gitlab.com/group/sub/app/-/issues/7",
            "https://bitbucket.org/team/app/issues/7",
        ],
    ] satisfies [GitWebTargetType, string, string, string][])(
        "links to %j on each provider",
        (target, github, gitlab, bitbucket) => {
            expect(createGitWebLink({ url: urls.github, target })).toBe(github);
            expect(createGitWebLink({ url: urls.gitlab, target })).toBe(gitlab);
            expect(createGitWebLink({ url: urls.bitbucket, target })).toBe(
                bitbucket,
            );
        },
    );

    it.each<["raw" | "edit", string, string, string]>([
        [
            "raw",
            "https://github.com/sgx4u/toolkit/raw/feature/x/a%20b.md",
            "https://gitlab.com/group/sub/app/-/raw/feature/x/a%20b.md",
            "https://bitbucket.org/team/app/raw/feature%2Fx/a%20b.md",
        ],
        [
            "edit",
            "https://github.com/sgx4u/toolkit/edit/feature/x/a%20b.md",
            "https://gitlab.com/group/sub/app/-/edit/feature/x/a%20b.md",
            "https://bitbucket.org/team/app/src/feature%2Fx/a%20b.md?mode=edit",
        ],
    ])("links to the %s page of a file", (view, github, gitlab, bitbucket) => {
        const target: GitWebTargetType = {
            kind: "file",
            reference: "feature/x",
            path: "a b.md",
            view,
        };

        expect(createGitWebLink({ url: urls.github, target })).toBe(github);
        expect(createGitWebLink({ url: urls.gitlab, target })).toBe(gitlab);
        expect(createGitWebLink({ url: urls.bitbucket, target })).toBe(
            bitbucket,
        );
    });

    it("marks lines on an edit page without asking for the source", () => {
        const target: GitWebTargetType = {
            kind: "file",
            reference: "main",
            path: "README.md",
            view: "edit",
            startLine: 3,
            endLine: 9,
        };

        expect(createGitWebLink({ url: urls.github, target })).toBe(
            "https://github.com/sgx4u/toolkit/edit/main/README.md#L3-L9",
        );
        expect(createGitWebLink({ url: urls.bitbucket, target })).toBe(
            "https://bitbucket.org/team/app/src/main/README.md?mode=edit#lines-3:9",
        );
    });

    it("does not take lines for a raw file", () => {
        const target: GitWebTargetType = {
            kind: "file",
            reference: "main",
            path: "a.ts",
            view: "raw",
            // @ts-expect-error A raw file has no lines to mark.
            startLine: 3,
        };

        expect(createGitWebLink({ url: urls.github, target })).toBe(
            "https://github.com/sgx4u/toolkit/raw/main/a.ts",
        );
    });

    it("encodes a name once", () => {
        expect(
            createGitWebLink({
                url: "https://github.com/a/my%20app",
                target: {
                    kind: "file",
                    reference: "fix#1",
                    path: "./docs/c# notes?.txt",
                },
            }),
        ).toBe(
            "https://github.com/a/my%20app/blob/fix%231/docs/c%23%20notes%3F.txt",
        );
        expect(createGitWebLink({ url: "https://github.com/a/50%off" })).toBe(
            "https://github.com/a/50%25off",
        );
    });

    it("reads a server of your own with provider", () => {
        const url = "http://git.example.com:8080/team/app.git";

        expect(createGitWebLink({ url })).toBeUndefined();
        expect(createGitWebLink({ url, provider: "gitlab" })).toBe(
            "http://git.example.com:8080/team/app",
        );
        expect(
            createGitWebLink({
                url: "ssh://git@git.example.com:2222/team/app.git",
                provider: "github",
            }),
        ).toBe("https://git.example.com/team/app");
    });

    it.each([
        ["no URL", "../toolkit", undefined],
        ["no owner", "git@github.com:toolkit.git", undefined],
        [
            "an empty reference",
            urls.github,
            { kind: "file", reference: "", path: "a" },
        ],
        [
            "an empty path",
            urls.github,
            { kind: "file", reference: "main", path: "" },
        ],
        [
            "a path out of the repository",
            urls.github,
            { kind: "file", reference: "main", path: "../a" },
        ],
        ["an empty commit", urls.github, { kind: "commit", commit: "" }],
        [
            "half a comparison",
            urls.github,
            { kind: "compare", from: "a", to: "" },
        ],
        ["the other half", urls.github, { kind: "compare", from: "", to: "b" }],
        [
            "line 0",
            urls.github,
            { kind: "file", reference: "main", path: "a", startLine: 0 },
        ],
        [
            "an end before the start",
            urls.github,
            {
                kind: "file",
                reference: "main",
                path: "a",
                startLine: 5,
                endLine: 2,
            },
        ],
        [
            "half a last line",
            urls.github,
            {
                kind: "file",
                reference: "main",
                path: "a",
                startLine: 1,
                endLine: 2.5,
            },
        ],
        [
            "an end without a start",
            urls.github,
            { kind: "file", reference: "main", path: "a", endLine: 2 },
        ],
        ["pull request 0", urls.github, { kind: "pullRequest", number: 0 }],
        ["half an issue", urls.github, { kind: "issue", number: 1.5 }],
    ] satisfies [string, string, GitWebTargetType | undefined][])(
        "gives undefined for %s",
        (_, url, target) => {
            expect(
                createGitWebLink({ url, ...(target && { target }) }),
            ).toBeUndefined();
        },
    );

    it("links the root folder for an empty path, and no path with a dot part", () => {
        const link = (path: string) =>
            createGitWebLink({
                url: "git@github.com:o/r.git",
                target: { kind: "folder", reference: "main", path },
            });
        expect(link("")).toBe("https://github.com/o/r/tree/main");
        expect(link("a/./b")).toBeUndefined();
    });

    it("refuses a line that is not whole", () => {
        expect(
            createGitWebLink({
                url: "git@github.com:o/r.git",
                target: {
                    kind: "file",
                    reference: "main",
                    path: "a.ts",
                    startLine: 1.5,
                },
            }),
        ).toBeUndefined();
    });

    it("knows a host written with www.", () => {
        expect(createGitWebLink({ url: "https://www.github.com/o/r" })).toBe(
            "https://github.com/o/r",
        );
    });

    it.each<[string, GitWebTargetType]>([
        ["a . branch", { kind: "folder", reference: "." }],
        ["a .. in a branch", { kind: "file", reference: "../x", path: "a" }],
        ["a .. commit", { kind: "commit", commit: ".." }],
        ["a .. side", { kind: "compare", from: "main", to: ".." }],
        ["a .patch commit", { kind: "commit", commit: "ab12.patch" }],
        ["a .diff newer side", { kind: "compare", from: "a", to: "b.diff" }],
    ])("gives undefined for %s", (_, target) => {
        expect(
            createGitWebLink({ url: "git@github.com:o/r.git", target }),
        ).toBeUndefined();
    });

    it("writes .diff where it is not read as a format", () => {
        expect(
            createGitWebLink({
                url: "git@bitbucket.org:o/r.git",
                target: { kind: "compare", from: "a", to: "b.diff" },
            }),
        ).toBe("https://bitbucket.org/o/r/branches/compare/b.diff%0Da");
    });

    it("opens the page of a Markdown file without lines", () => {
        const target = {
            kind: "file",
            reference: "main",
            path: "README.md",
        } as const;

        expect(createGitWebLink({ url: urls.github, target })).toBe(
            "https://github.com/sgx4u/toolkit/blob/main/README.md",
        );
    });

    it.each(["a.mkd", "a.MDOWN", "a.rst", "a.adoc", "a.org"])(
        "opens the source of %s for a link to lines",
        (path) => {
            expect(
                createGitWebLink({
                    url: "git@github.com:sgx4u/toolkit.git",
                    target: {
                        kind: "file",
                        reference: "main",
                        path,
                        startLine: 3,
                    },
                }),
            ).toBe(
                `https://github.com/sgx4u/toolkit/blob/main/${path}?plain=1#L3`,
            );
        },
    );
});
