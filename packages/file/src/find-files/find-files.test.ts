import {
    mkdir,
    mkdtemp,
    readdir,
    rm,
    symlink,
    writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findFiles } from "./find-files.js";

vi.mock("node:fs/promises", async (importOriginal) => {
    const original = await importOriginal<typeof import("node:fs/promises")>();

    return { ...original, readdir: vi.fn(original.readdir) };
});

const isWindows = process.platform === "win32";

let folder = "";

beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "find files "));
    vi.mocked(readdir).mockClear();
});

afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
}, 60_000);

/** The path of `name` in the folder of the test. */
function at(name: string): string {
    return path.join(folder, name);
}

/** Writes files, with the folders they need. A pair gives the content. */
async function write(...files: (string | [string, string])[]): Promise<void> {
    for (const file of files) {
        const [name, content] = typeof file === "string" ? [file, ""] : file;
        await mkdir(path.dirname(at(name)), { recursive: true });
        await writeFile(at(name), content);
    }
}

/** The folders that were read, relative to the folder of the test. */
function readFolders(): string[] {
    return vi
        .mocked(readdir)
        .mock.calls.map(([name]) =>
            path.relative(folder, String(name)).replaceAll("\\", "/"),
        )
        .sort();
}

/** Searches the folder of the test. */
function find(options: Parameters<typeof findFiles>[0] = {}) {
    return findFiles({ directory: folder, ...options });
}

describe("findFiles", () => {
    it("rejects an empty directory, as Node does", async () => {
        await expect(findFiles({ directory: "" })).rejects.toMatchObject({
            code: "ENOENT",
        });
    });

    it("lists every file with /, sorted by code unit", async () => {
        await write("b.txt", "C.txt", "a/z.txt", "a-b", "a/y/x");
        await mkdir(at("empty"));

        await expect(find()).resolves.toEqual([
            "C.txt",
            "a-b",
            "a/y/x",
            "a/z.txt",
            "b.txt",
        ]);
    });

    it("applies a list of globs in order", async () => {
        await write("index.ts", "ui/a.ts", "ui/a.test.ts", "readme.md");

        await expect(
            find({ pattern: ["**/*.ts", "!**/*.test.ts"] }),
        ).resolves.toEqual(["index.ts", "ui/a.ts"]);
        await expect(find({ pattern: "./ui/*.ts" })).resolves.toEqual([
            "ui/a.test.ts",
            "ui/a.ts",
        ]);
        await expect(find({ pattern: [] })).resolves.toEqual([]);
        await expect(find({ pattern: "ui/a.ts" })).resolves.toEqual([
            "ui/a.ts",
        ]);
    });

    it("leaves out names that start with a dot unless asked", async () => {
        await write(".env", ".github/ci.yml", "a", "b/.hidden");

        await expect(find()).resolves.toEqual(["a"]);
        expect(readFolders()).toEqual(["", "b"]);
        await expect(find({ dot: true })).resolves.toEqual([
            ".env",
            ".github/ci.yml",
            "a",
            "b/.hidden",
        ]);
        await expect(find({ pattern: ".github/**" })).resolves.toEqual([
            ".github/ci.yml",
        ]);
        await expect(find({ pattern: "{.env,a}" })).resolves.toEqual([
            ".env",
            "a",
        ]);
        await expect(find({ pattern: "**/[.]hidden" })).resolves.toEqual([
            "b/.hidden",
        ]);
    });

    it("takes files away from ** for a list of only exclusions", async () => {
        await write(".env", "a", "b/c", ".git/config");

        await expect(find({ pattern: "!a" })).resolves.toEqual(["b/c"]);
        expect(readFolders()).toEqual(["", "b"]);
        await expect(find({ pattern: ["!a", "!b/**"] })).resolves.toEqual([]);
        await expect(find({ pattern: "!a", dot: true })).resolves.toEqual([
            ".env",
            ".git/config",
            "b/c",
        ]);
        await expect(find({ pattern: [] })).resolves.toEqual([]);
    });

    it("compares letters without case only when asked", async () => {
        await write("Src/A.TS");

        await expect(find({ pattern: "src/*.ts" })).resolves.toEqual([]);
        await expect(
            find({ pattern: "src/*.ts", ignoreCase: true }),
        ).resolves.toEqual(["Src/A.TS"]);
    });

    it("reads only the folders on the way to the start of a glob and below", async () => {
        await write("src/pages/a.ts", "src/pages/x/b.ts", "src/lib/c", "d/e");

        await expect(find({ pattern: "src/pages/**" })).resolves.toEqual([
            "src/pages/a.ts",
            "src/pages/x/b.ts",
        ]);
        expect(readFolders()).toEqual(["", "src", "src/pages", "src/pages/x"]);
    });

    it("reads no deeper than a glob without ** reaches", async () => {
        await write("a/b/c/d.ts", "a/b.ts");

        await expect(find({ pattern: "*/*.ts" })).resolves.toEqual(["a/b.ts"]);
        expect(readFolders()).toEqual(["", "a"]);
        await expect(find({ pattern: "a/{b.ts,b/c/d.ts}" })).resolves.toEqual([
            "a/b.ts",
            "a/b/c/d.ts",
        ]);
        await expect(find({ pattern: "a/*{*,x}" })).resolves.toContain(
            "a/b.ts",
        );
    });

    it("does not read an excluded folder that nothing adds to again", async () => {
        await write("node_modules/a/i.js", "src/node_modules/j.js", "src/k.js");

        await expect(
            find({ pattern: ["**", "!**/node_modules/**"] }),
        ).resolves.toEqual(["src/k.js"]);
        expect(readFolders()).toEqual(["", "src"]);

        await expect(
            find({
                pattern: ["**", "!node_modules/**", "node_modules/a/*"],
            }),
        ).resolves.toContain("node_modules/a/i.js");
    });

    it("keeps an excluded folder unread for later globs that cannot reach it", async () => {
        await write("i.ts", "bin/cli", "node_modules/x/n.ts");

        for (const exclusion of ["!node_modules/**", "!**/node_modules/**"]) {
            vi.mocked(readdir).mockClear();
            await expect(
                find({ pattern: ["**/*.ts", exclusion, "bin/cli"] }),
            ).resolves.toEqual(["bin/cli", "i.ts"]);
            expect(readFolders()).toEqual(["", "bin"]);
        }
    });

    it("reads an excluded folder again only as far as a later glob reaches", async () => {
        await write("a/b/c.ts", "a/keep/d.ts", "a/keep/deep/e.ts", "f.ts");

        await expect(
            find({ pattern: ["**/*.ts", "!a/**", "a/keep/*.ts"] }),
        ).resolves.toEqual(["a/keep/d.ts", "f.ts"]);
        expect(readFolders()).toEqual(["", "a", "a/keep"]);
    });

    it("drops the hidden files of a folder an exclusion leaves unread", async () => {
        await write(".env", "x/.env", "x/a");

        await expect(find({ pattern: ["**/.env", "!x/**"] })).resolves.toEqual([
            ".env",
        ]);
        await expect(find({ pattern: "!x/**", dot: true })).resolves.toEqual([
            ".env",
        ]);
    });

    it("excludes a folder whose name starts with !", async () => {
        await write("!keep/a", "other/b");

        await expect(find({ pattern: ["**", "!./!keep/**"] })).resolves.toEqual(
            ["other/b"],
        );
        await expect(find({ pattern: "!./!keep/**" })).resolves.toEqual([
            "other/b",
        ]);
    });

    it("lists a link to a file and does not enter a link to a folder", async () => {
        await write("real/a", "b");
        await symlink(folder, at("real/circle"), "junction");
        await symlink(at("nowhere"), at("broken"), "junction");
        const expected = ["b", "real/a"];
        try {
            await symlink(at("b"), at("c"), "file");
            await symlink(at("nowhere"), at("d"), "file");
            expected.splice(1, 0, "c");
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "EPERM") throw error;
        }

        await expect(find()).resolves.toEqual(expected);
    });

    it("leaves out what .gitignore files ignore", async () => {
        await write(
            [".gitignore", "dist/\n*.log\n!keep.log\n# note\n"],
            "index.ts",
            "dist/index.js",
            "a.log",
            "keep.log",
            [
                "sub/.gitignore",
                "\uFEFF!b.log\r\n/top\r\nin/out\r\ntail  \r\n/\r\n!\r\n",
            ],
            "sub/b.log",
            "sub/top",
            "sub/x/top",
            "sub/in/out",
            "sub/x/in/out",
            "sub/x/tail",
            "other/b.log",
            "other/top",
        );

        await expect(find({ usesGitIgnore: true })).resolves.toEqual([
            "index.ts",
            "keep.log",
            "other/top",
            "sub/b.log",
            "sub/x/in/out",
            "sub/x/top",
        ]);
        await expect(find()).resolves.toContain("dist/index.js");
    });

    it("never enters .git, and lists .gitignore itself with dot", async () => {
        await write(".git/config", ".gitignore", "a");

        await expect(find({ usesGitIgnore: true, dot: true })).resolves.toEqual(
            [".gitignore", "a"],
        );
        expect(readFolders()).toEqual([""]);
    });

    it("reads nested rules in a folder whose name has glob characters", async () => {
        const name = "[id] #1 !x";
        await write(
            [`${name}/.gitignore`, "skip\n**/deep\n"],
            `${name}/skip`,
            `${name}/keep`,
            `${name}/a/deep`,
            "skip",
        );

        await expect(find({ usesGitIgnore: true })).resolves.toEqual([
            `${name}/keep`,
            "skip",
        ]);
    });

    it("applies the rules above a start below the top of the repository", async () => {
        await write(
            [".gitignore", "*.log\nignored/\n"],
            ".git/config",
            ["app/.gitignore", "/secret\n"],
            "app/web/a.log",
            "app/web/b",
            "app/secret",
            "ignored/sub/c",
        );

        await expect(
            find({ directory: at("app/web"), usesGitIgnore: true }),
        ).resolves.toEqual(["b"]);
        await expect(
            find({ directory: at("app"), usesGitIgnore: true }),
        ).resolves.toEqual(["web/b"]);
        await expect(
            find({ directory: at("ignored/sub"), usesGitIgnore: true }),
        ).resolves.toEqual([]);
    });

    it("compares rules without case on Windows and macOS", async () => {
        await write([".gitignore", "BUILD/\n"], "build/a");

        await expect(find({ usesGitIgnore: true })).resolves.toEqual(
            isWindows || process.platform === "darwin" ? [] : ["build/a"],
        );
    });

    it("does not follow a .gitignore that is a symbolic link", async (context) => {
        await write("a", ["rules", "a\n"]);
        try {
            await symlink(at("rules"), at(".gitignore"), "file");
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "EPERM") throw error;
            context.skip();
        }

        await expect(find({ usesGitIgnore: true })).resolves.toEqual([
            "a",
            "rules",
        ]);
    });

    it("reads no info/exclude and takes a repository inside as a folder", async () => {
        await write(
            [".git/info/exclude", "a\n"],
            [".gitignore", "*.log\n"],
            "a",
            "inner/.git/config",
            "inner/b",
            "inner/c.log",
        );

        await expect(find({ usesGitIgnore: true })).resolves.toEqual([
            "a",
            "inner/b",
        ]);
    });

    it("reads the rules above the folder a linked directory leads to", async () => {
        await write(
            [".git/config", ""],
            [".gitignore", "*.log\n"],
            "repo/a.log",
            "repo/b",
        );
        await symlink(at("repo"), at("linked"), "junction");

        await expect(
            findFiles({ directory: at("linked"), usesGitIgnore: true }),
        ).resolves.toEqual(["b"]);
    });

    it("compares rules the same way with ignoreCase", async () => {
        await write([".gitignore", "BUILD/\n"], "build/a");

        await expect(
            find({ usesGitIgnore: true, ignoreCase: true }),
        ).resolves.toEqual(
            isWindows || process.platform === "darwin" ? [] : ["build/a"],
        );
    });

    it("walks a very deep tree without recursion", async () => {
        const names = Array.from({ length: 1500 }, () => "d");
        const deep = path.join(folder, ...names);
        await mkdir(deep, { recursive: true });
        await writeFile(path.join(deep, "f"), "");

        await expect(find()).resolves.toEqual([`${names.join("/")}/f`]);
    }, 60_000);

    it("skips a folder that vanishes and rejects one it cannot read", async () => {
        await write("a/x", "b/y");
        const original = vi.mocked(readdir).getMockImplementation()!;
        const read = original as unknown as (
            ...values: unknown[]
        ) => Promise<never>;
        const fail = (name: string, code: string) =>
            vi
                .mocked(readdir)
                .mockImplementation(((target: string, options: unknown) =>
                    target === at(name)
                        ? Promise.reject(
                              Object.assign(new Error(code), { code }),
                          )
                        : read(target, options)) as unknown as typeof readdir);

        fail("a", "ENOENT");
        await expect(find()).resolves.toEqual(["b/y"]);
        fail("a", "EACCES");
        await expect(find()).rejects.toMatchObject({ code: "EACCES" });
        vi.mocked(readdir).mockImplementation(original);
    });

    it("rejects a missing folder and a file as the folder", async () => {
        await write("a");

        await expect(find({ directory: at("none") })).rejects.toMatchObject({
            code: "ENOENT",
        });
        await expect(find({ directory: at("a") })).rejects.toMatchObject({
            code: "ENOTDIR",
        });
        await expect(
            find({ directory: at("none"), usesGitIgnore: true }),
        ).rejects.toMatchObject({ code: "ENOENT" });
        await mkdir(at(".git"));
        await writeFile(at(".gitignore"), "none/\n");
        await expect(
            find({ directory: at("none"), usesGitIgnore: true }),
        ).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("rejects with the reason of an abort, before and during", async () => {
        await write("a/b/c");
        const reason = new Error("stop");

        await expect(find({ signal: AbortSignal.abort(reason) })).rejects.toBe(
            reason,
        );

        const controller = new AbortController();
        const running = find({ signal: controller.signal });
        controller.abort(reason);
        await expect(running).rejects.toBe(reason);
    });

    it.each([
        "/etc/*",
        "../x",
        "./../x",
        "!../x",
        ...(isWindows ? ["C:/x/*"] : []),
    ])("throws a RangeError for the glob %s", async (pattern) => {
        await expect(find({ pattern })).rejects.toThrow(RangeError);
    });

    it("takes a group that starts with ! as a group", async () => {
        await write("a", "b");

        await expect(find({ pattern: "!(a)" })).resolves.toEqual(["b"]);
    });
});
