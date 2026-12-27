import {
    mkdir,
    mkdtemp,
    realpath,
    rm,
    symlink,
    writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveInside } from "./resolve-inside.js";

let folder = "";

beforeAll(async () => {
    folder = await realpath(
        await mkdtemp(path.join(tmpdir(), "resolve inside ")),
    );
    await mkdir(at("files/a"), { recursive: true });
    await mkdir(at("files-2"));
    await writeFile(at("files/a/b.txt"), "");
    await writeFile(at("files-2/secret"), "");
    await link("files/a", "files/inside");
    await link("files-2", "files/sibling");
    await link("files", "files/itself");
    await link("gone", "files/dangling");
    await link("files", "shortcut");
    await link("files/loop-b", "files/loop-a");
    await link("files/loop-a", "files/loop-b");
});

afterAll(async () => {
    await rm(folder, { recursive: true, force: true });
});

/** The path of `name` in the folder of the tests. */
function at(name: string): string {
    return path.join(folder, name);
}

/** Makes a link to a folder; on Windows a junction, which needs no right. */
function link(target: string, name: string): Promise<void> {
    return symlink(at(target), at(name), "junction");
}

/** Resolves a path in the `files` folder. */
function resolve(value: string) {
    return resolveInside({ directory: at("files"), path: value });
}

describe("resolveInside", () => {
    it.each([
        ["a/b.txt", "files/a/b.txt"],
        ["a/.", "files/a"],
        ["./a", "files/a"],
        ["a/new.txt", "files/a/new.txt"],
        ["new/deep/er.txt", "files/new/deep/er.txt"],
        ["a/b.txt/below", "files/a/b.txt/below"],
        ["inside/b.txt", "files/a/b.txt"],
        ["inside/new.txt", "files/a/new.txt"],
    ])("resolves %s", async (value, expected) => {
        await expect(resolve(value)).resolves.toEqual({
            success: true,
            path: at(expected),
        });
    });

    it.each([
        "",
        ".",
        "./",
        "..",
        "../etc/passwd",
        "a/../../x",
        "/etc/passwd",
        "C:\\x",
        "\\\\server\\share",
        "%2e%2e/x",
        "a//b",
        "CON",
        "a:b",
        "a\0b",
    ])("calls %j unsafe", async (value) => {
        await expect(resolve(value)).resolves.toEqual({
            success: false,
            reason: "unsafePath",
        });
    });

    it.each(["sibling", "sibling/secret", "sibling/new.txt", "itself"])(
        "refuses %s, which leads out",
        async (value) => {
            await expect(resolve(value)).resolves.toEqual({
                success: false,
                reason: "outsideDirectory",
            });
        },
    );

    it.each(["dangling", "dangling/x", "loop-a", "loop-a/x"])(
        "calls %s a broken link",
        async (value) => {
            await expect(resolve(value)).resolves.toEqual({
                success: false,
                reason: "brokenLink",
            });
        },
    );

    it("takes a folder that is itself a link", async () => {
        await expect(
            resolveInside({ directory: at("shortcut"), path: "a/b.txt" }),
        ).resolves.toEqual({ success: true, path: at("files/a/b.txt") });
    });

    it("rejects when the folder is missing or is a file", async () => {
        await expect(
            resolveInside({ directory: at("none"), path: "a" }),
        ).rejects.toMatchObject({ code: "ENOENT" });
        await expect(
            resolveInside({ directory: at("files/a/b.txt"), path: "a" }),
        ).rejects.toMatchObject({ code: "ENOTDIR" });
    });
});
