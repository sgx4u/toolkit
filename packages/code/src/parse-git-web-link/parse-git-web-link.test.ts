import { describe, expect, it } from "vitest";
import { createGitWebLink } from "../create-git-web-link/create-git-web-link.js";
import type { GitWebTargetType } from "../create-git-web-link/create-git-web-link.type.js";
import { parseGitWebLink } from "./parse-git-web-link.js";

const read = (url: string, references?: string[]) =>
    parseGitWebLink({ url, ...(references && { references }) })?.target;

const github = "https://github.com/o/r";
const gitlab = "https://gitlab.com/g/s/app";
const bitbucket = "https://bitbucket.org/team/app";

describe("parseGitWebLink", () => {
    it.each([
        [github, "github", github],
        [`${github}/`, "github", github],
        [`${github}.git`, "github", github],
        [`${github}?tab=readme-ov-file#usage`, "github", github],
        ["http://www.github.com/o/r", "github", "http://github.com/o/r"],
        ["  HTTPS://GitHub.com/o/r  ", "github", github],
        ["https://me:secret@github.com/o/r", "github", github],
        [gitlab, "gitlab", gitlab],
        [
            "https://gitlab.com/g/s/issues",
            "gitlab",
            "https://gitlab.com/g/s/issues",
        ],
        [bitbucket, "bitbucket", bitbucket],
    ])("reads the repository page %j", (url, provider, root) => {
        expect(parseGitWebLink({ url })).toStrictEqual({
            url: root,
            provider,
            target: undefined,
        });
    });

    it.each([
        [
            `${github}/blob/main/src/a.ts`,
            { kind: "file", reference: "main", path: "src/a.ts" },
        ],
        [
            `${github}/blame/main/a.ts#L3`,
            { kind: "file", reference: "main", path: "a.ts", startLine: 3 },
        ],
        [
            `${github}/blob/main/a.ts#L3C1-L9C2`,
            {
                kind: "file",
                reference: "main",
                path: "a.ts",
                startLine: 3,
                endLine: 9,
            },
        ],
        [
            `${github}/blob/main/a.ts#L9-L3`,
            {
                kind: "file",
                reference: "main",
                path: "a.ts",
                startLine: 3,
                endLine: 9,
            },
        ],
        [
            `${github}/blob/main/README.md?plain=1#L0`,
            { kind: "file", reference: "main", path: "README.md" },
        ],
        [
            `${github}/raw/refs/heads/main/a.ts`,
            { kind: "file", reference: "main", path: "a.ts" },
        ],
        [
            `${github}/edit/main/src/a.ts`,
            { kind: "file", reference: "main", path: "src/a.ts" },
        ],
        [
            `${gitlab}/-/edit/main/a.ts`,
            { kind: "file", reference: "main", path: "a.ts" },
        ],
        [
            `${gitlab}/edit/main/a.ts`,
            { kind: "file", reference: "main", path: "a.ts" },
        ],
        [
            `${bitbucket}/src/main/a.ts?mode=edit&at=main`,
            { kind: "file", reference: "main", path: "a.ts" },
        ],
        [
            `${github}/tree/canary/examples/hello-world`,
            {
                kind: "folder",
                reference: "canary",
                path: "examples/hello-world",
            },
        ],
        [
            `${github}/tree/refs/x`,
            { kind: "folder", reference: "refs", path: "x" },
        ],
        [
            `${gitlab}/-/tree/refs/heads/x`,
            { kind: "folder", reference: "refs", path: "heads/x" },
        ],
        [
            `${github}/blob/main/a.ts#L${"9".repeat(20)}`,
            { kind: "file", reference: "main", path: "a.ts" },
        ],
        [`${github}/tree/main/`, { kind: "folder", reference: "main" }],
        [
            `${github}/blob/fix%231/c%23%20notes%3F.txt`,
            { kind: "file", reference: "fix#1", path: "c# notes?.txt" },
        ],
        [
            `${github}/blob/main/50%.txt`,
            { kind: "file", reference: "main", path: "50%.txt" },
        ],
        [`${github}/commit/ab12`, { kind: "commit", commit: "ab12" }],
        [
            `${github}/compare/v1...feature/x`,
            { kind: "compare", from: "v1", to: "feature/x" },
        ],
        [`${github}/pull/12`, { kind: "pullRequest", number: 12 }],
        [`${github}/pull/12/files`, { kind: "pullRequest", number: 12 }],
        [`${github}/issues/7#issuecomment-1`, { kind: "issue", number: 7 }],
        [`${gitlab}/-/work_items/7`, { kind: "issue", number: 7 }],
        [
            `${gitlab}/-/merge_requests/3/diffs`,
            { kind: "pullRequest", number: 3 },
        ],
        [
            `${gitlab}/-/blob/main/a.ts#L3-9`,
            {
                kind: "file",
                reference: "main",
                path: "a.ts",
                startLine: 3,
                endLine: 9,
            },
        ],
        [
            `${gitlab}/blob/main/a.ts`,
            { kind: "file", reference: "main", path: "a.ts" },
        ],
        [`${gitlab}/tree/main`, { kind: "folder", reference: "main" }],
        [
            `${bitbucket}/src/main/docs/`,
            { kind: "folder", reference: "main", path: "docs" },
        ],
        [`${bitbucket}/src/main/`, { kind: "folder", reference: "main" }],
        [
            `${bitbucket}/annotate/main/a.ts#lines-3:9`,
            {
                kind: "file",
                reference: "main",
                path: "a.ts",
                startLine: 3,
                endLine: 9,
            },
        ],
        [
            `${bitbucket}/pull-requests/5/fix-the-thing/diff`,
            { kind: "pullRequest", number: 5 },
        ],
    ])("reads %j", (url, target) => {
        expect(read(url)).toStrictEqual(target);
    });

    it.each([
        "https://raw.githubusercontent.com/o/r/main/src/a.ts",
        "https://raw.githubusercontent.com/o/r/refs/heads/main/src/a.ts",
        "https://raw.githubusercontent.com/o/r/refs/tags/main/src/a.ts?token=x",
    ])("reads the raw address %j", (url) => {
        expect(parseGitWebLink({ url })).toStrictEqual({
            url: github,
            provider: "github",
            target: { kind: "file", reference: "main", path: "src/a.ts" },
        });
    });

    it("reads the raw host as GitHub, whatever the provider", () => {
        const url = "https://raw.githubusercontent.com/o/r/main/a.ts";

        expect(parseGitWebLink({ url, provider: "gitlab" })).toStrictEqual({
            url: github,
            provider: "github",
            target: { kind: "file", reference: "main", path: "a.ts" },
        });
    });

    it("takes the longest known reference on whole parts", () => {
        const url = `${github}/tree/feature/login/src`;

        expect(read(url)).toStrictEqual({
            kind: "folder",
            reference: "feature",
            path: "login/src",
        });
        expect(
            read(url, ["feature/log", "feature", "feature/login", ""]),
        ).toStrictEqual({
            kind: "folder",
            reference: "feature/login",
            path: "src",
        });
        expect(read(url, ["feature/login", "feature"])).toStrictEqual({
            kind: "folder",
            reference: "feature/login",
            path: "src",
        });
        expect(read(url, ["feature/login/src"])).toStrictEqual({
            kind: "folder",
            reference: "feature/login/src",
        });
        expect(
            read(`${bitbucket}/src/feature%2Fx/a`, ["feature"]),
        ).toStrictEqual({ kind: "file", reference: "feature/x", path: "a" });
    });

    it.each([
        "",
        "../toolkit",
        "github.com/o/r",
        "git@github.com:o/r.git",
        "ssh://git@github.com/o/r",
        "https://github.com",
        "https://github.com/o",
        "https://github.com/settings/tokens",
        "https://github.com/orgs/x",
        "https://github.com/Settings/tokens",
        ...[
            "advisories/GHSA-jf85-cpcp-j695",
            "customer-stories/enterprise",
            "edu/students",
            "enterprises/acme",
            "features/actions",
            "readme/guides",
            "resources/articles",
            "security/advanced-security",
            "solutions/industry",
            "team/x",
        ].map((page) => `https://github.com/${page}`),
        "https://gitlab.com/oauth/authorize",
        "https://gitlab.com/import/github",
        `${github}/commit/ab12.patch`,
        `${github}/commit/ab12.diff`,
        `${github}/compare/a...b.diff`,
        `${gitlab}/-/commit/ab12.patch`,
        `${gitlab}/-/compare/a...b.patch`,
        "https://gitlab.com/groups/x",
        "https://git.example.com/o/r",
        "https://gist.github.com/o/r",
        "https://raw.githubusercontent.com/o/r",
        "https://raw.githubusercontent.com/o/r/main",
        `${github}/actions`,
        `${github}/actions/runs/123`,
        `${github}/wiki/a/b`,
        `${github}/work_items/7`,
        `${github}/merge_requests/3`,
        `${github}/tree/a%5Cb`,
        `${bitbucket}/branches/other/x`,
        `${bitbucket}/pull/3`,
        `${bitbucket}/src/main/a%2Fb`,
        `${github}/pulls`,
        `${github}/issues/new`,
        `${github}/pull/0`,
        `${github}/pull/99999999999999999999`,
        `${github}/commits/main`,
        `${github}/commit/ab12/more`,
        `${github}/compare/main`,
        `${github}/compare/a...b...c`,
        `${github}/blob/main`,
        `${github}/edit/main`,
        `${bitbucket}/edit/main/a.ts`,
        `${github}/tree`,
        `${github}/tree/main/..%2F..%2Fetc`,
        `${github}/blob/main/a%5Cb`,
        `${github}/blob/main/a%00`,
        "https://github.com/o%2Fx/r",
        `${gitlab}/merge_requests/3`,
        `${gitlab}/commit/ab12`,
        `${gitlab}/-/pipelines`,
        "https://gitlab.com/app/-/tree/main",
        `${bitbucket}/src`,
        `${bitbucket}/commits/branch/main`,
        `${bitbucket}/branches/compare/main`,
        `${bitbucket}/branches/compare/a%0Db%0Dc`,
        `${gitlab}/-/pull/3`,
        `${bitbucket}/src/a%2F..%2Fb/x`,
    ])("gives undefined for %j", (url) => {
        expect(parseGitWebLink({ url })).toBeUndefined();
    });

    it("reads .diff as part of a name where it is not a format", () => {
        expect(read(`${github}/compare/a.diff...b`)).toStrictEqual({
            kind: "compare",
            from: "a.diff",
            to: "b",
        });
        expect(read(`${bitbucket}/branches/compare/b.diff%0Da`)).toStrictEqual({
            kind: "compare",
            from: "a",
            to: "b.diff",
        });
    });

    it("keeps the site's page names for a server of your own", () => {
        const url = "https://ghe.example.com/security/app/issues/1";

        expect(parseGitWebLink({ url, provider: "github" })).toBeUndefined();
    });

    it("reads a server of your own with provider", () => {
        const url = "http://git.example.com:8080/team/app/-/issues/4";

        expect(parseGitWebLink({ url, provider: "gitlab" })).toStrictEqual({
            url: "http://git.example.com:8080/team/app",
            provider: "gitlab",
            target: { kind: "issue", number: 4 },
        });
    });

    const targets: GitWebTargetType[] = [
        { kind: "file", reference: "main", path: "src/a b#.ts" },
        {
            kind: "file",
            reference: "feature/x",
            path: "README.md",
            startLine: 3,
            endLine: 9,
        },
        { kind: "file", reference: "main", path: "a.ts", startLine: 3 },
        { kind: "folder", reference: "feature/x", path: "src/lib" },
        { kind: "folder", reference: "main" },
        { kind: "commit", commit: "ab12" },
        { kind: "compare", from: "v1.0.0", to: "feature/x" },
        { kind: "pullRequest", number: 12 },
        { kind: "issue", number: 7 },
    ];

    it.each([github, gitlab, bitbucket])(
        "reads a raw or edit link for %s as the file",
        (url) => {
            const file = {
                kind: "file",
                reference: "feature/x",
                path: "a.ts",
            } as const;
            for (const view of ["raw", "edit"] as const) {
                const link = createGitWebLink({
                    url,
                    target: { ...file, view },
                })!;

                expect(read(link, ["feature/x"])).toStrictEqual(file);
            }
        },
    );

    it.each([github, gitlab, bitbucket])(
        "reads back what createGitWebLink writes for %s",
        (url) => {
            for (const target of targets) {
                const link = createGitWebLink({ url, target })!;

                expect(read(link, ["feature/x"])).toStrictEqual(target);
            }
        },
    );
});
