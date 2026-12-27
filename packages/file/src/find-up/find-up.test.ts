import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findUp } from "./find-up.js";

let folder = "";

beforeAll(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "find up "));
    await mkdir(at("app/src/ui"), { recursive: true });
    await mkdir(at("app/.git"));
    await mkdir(at("app/src/marker-7f3a"));
    await writeFile(at("app/marker-7f3a"), "");
    await writeFile(at("app/package.json"), "{}");
    await writeFile(at("app/src/ui/b-7f3a"), "");
    await writeFile(at("app/src/ui/a-7f3a"), "");
    await mkdir(at("app/.config"));
    await writeFile(at("app/.config/tool.json"), "{}");
    await symlink(at("nowhere"), at("app/src/dangling-7f3a"), "junction");
    await symlink(at("app/.git"), at("app/src/linked-7f3a"), "junction");
});

afterAll(async () => {
    await rm(folder, { recursive: true, force: true });
});

/** The path of `name` in the folder of the tests. */
function at(name: string): string {
    return path.join(folder, name);
}

describe("findUp", () => {
    it("finds a name in a folder above", async () => {
        await expect(
            findUp({ name: "package.json", directory: at("app/src/ui") }),
        ).resolves.toBe(at("app/package.json"));
    });

    it("lets the nearest folder win, then the order of the names", async () => {
        const directory = at("app/src/ui");

        await expect(
            findUp({ name: ["package.json", "a-7f3a", "b-7f3a"], directory }),
        ).resolves.toBe(at("app/src/ui/a-7f3a"));
        await expect(
            findUp({ name: ["b-7f3a", "a-7f3a"], directory }),
        ).resolves.toBe(at("app/src/ui/b-7f3a"));
    });

    it("keeps to the wanted type", async () => {
        const directory = at("app/src/ui");
        const stopDirectory = folder;
        const find = (type: "file" | "directory" | "any") =>
            findUp({ name: "marker-7f3a", directory, stopDirectory, type });

        await expect(find("any")).resolves.toBe(at("app/src/marker-7f3a"));
        await expect(find("directory")).resolves.toBe(
            at("app/src/marker-7f3a"),
        );
        await expect(find("file")).resolves.toBe(at("app/marker-7f3a"));
    });

    it("searches the stop folder and nothing above it", async () => {
        const directory = at("app/src/ui");

        await expect(
            findUp({
                name: "package.json",
                directory,
                stopDirectory: at("app"),
            }),
        ).resolves.toBe(at("app/package.json"));
        await expect(
            findUp({
                name: "package.json",
                directory,
                stopDirectory: `${at("app/src")}${path.sep}`,
            }),
        ).resolves.toBeUndefined();
        await expect(
            findUp({
                name: "package.json",
                directory,
                stopDirectory: directory,
            }),
        ).resolves.toBeUndefined();
    });

    it("gives undefined at the root", async () => {
        await expect(
            findUp({ name: "no-such-name-7f3a9c1e" }),
        ).resolves.toBeUndefined();
    });

    it("starts at the folder of a file, and takes a name that is a path", async () => {
        await expect(
            findUp({
                name: ".config/tool.json",
                directory: at("app/src/ui/a-7f3a"),
            }),
        ).resolves.toBe(at("app/.config/tool.json"));
    });

    it("searches the folder of a file that is also the stop folder", async () => {
        const file = at("app/src/ui/a-7f3a");

        await expect(
            findUp({ name: "b-7f3a", directory: file, stopDirectory: file }),
        ).resolves.toBe(at("app/src/ui/b-7f3a"));
        await expect(
            findUp({
                name: "package.json",
                directory: file,
                stopDirectory: file,
            }),
        ).resolves.toBeUndefined();
    });

    it("rejects an empty folder, as Node does", async () => {
        await expect(
            findUp({ name: "a", directory: "" }),
        ).rejects.toMatchObject({ code: "ENOENT" });
        await expect(
            findUp({ name: "a", stopDirectory: "" }),
        ).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("follows links and passes a link that leads nowhere", async () => {
        await expect(
            findUp({
                name: ["dangling-7f3a", "linked-7f3a"],
                directory: at("app/src"),
                type: "directory",
            }),
        ).resolves.toBe(at("app/src/linked-7f3a"));
    });

    it("counts a link that leads back to itself as absent", async () => {
        const circle = at("app/src/ui/circle-7f3a");
        await symlink(circle, circle, "junction");

        await expect(
            findUp({
                name: "circle-7f3a",
                directory: at("app/src/ui"),
                stopDirectory: folder,
            }),
        ).resolves.toBeUndefined();
    });

    it("searches from the current folder by default", async () => {
        await expect(findUp({ name: "package.json" })).resolves.toBe(
            path.resolve("package.json"),
        );
    });

    it("rejects an empty name and a stop folder that is not above", async () => {
        await expect(findUp({ name: ["a", ""] })).rejects.toThrow(RangeError);
        await expect(
            findUp({
                name: "a",
                directory: at("app"),
                stopDirectory: at("app/src"),
            }),
        ).rejects.toThrow(/^findUp: stopDirectory must be/u);
        await expect(
            findUp({
                name: "a",
                directory: at("app-2"),
                stopDirectory: at("app"),
            }),
        ).rejects.toThrow(RangeError);
    });

    it("searches above a directory that does not exist", async () => {
        await expect(
            findUp({ name: "package.json", directory: at("app/gone/deeper") }),
        ).resolves.toBe(at("app/package.json"));
    });

    it("rejects another error of the file system", async () => {
        await expect(
            findUp({ name: "a\0b", directory: folder }),
        ).rejects.toMatchObject({ code: "ERR_INVALID_ARG_VALUE" });
    });
});
