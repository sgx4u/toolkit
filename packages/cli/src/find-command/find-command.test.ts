import {
    chmod,
    mkdir,
    mkdtemp,
    rm,
    symlink,
    writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findCommand, runCommand } from "../index.js";

const isWindows = process.platform === "win32";

let folder = "";
beforeAll(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "find command "));
    await mkdir(path.join(folder, "bin", "a-directory.cmd"), {
        recursive: true,
    });
    for (const name of ["tool", "tool.cmd", "plain.txt", "both.exe"]) {
        await writeFile(path.join(folder, "bin", name), "x");
    }
    await writeFile(path.join(folder, "bin", "both.cmd"), "x");
    await writeFile(path.join(folder, "tool.cmd"), "x");
    await writeFile(path.join(folder, "planted.cmd"), "x");
    await chmod(path.join(folder, "bin", "tool"), 0o755);
});
afterAll(async () => {
    await rm(folder, { recursive: true, force: true });
});

/** A `PATH` of the test's own `bin` folder. */
function withBin(extra: Record<string, string> = {}): Record<string, string> {
    return { PATH: path.join(folder, "bin"), ...extra };
}

describe("findCommand", () => {
    it("finds the program of this process by its path", async () => {
        await expect(findCommand({ command: process.execPath })).resolves.toBe(
            process.execPath,
        );
    });

    it("finds a name on PATH", async () => {
        const found = await findCommand({ command: "node" });

        expect(path.isAbsolute(found as string)).toBe(true);
    });

    it("gives a file that runCommand refuses to start", async () => {
        const options = {
            command: process.execPath,
            directory: path.join(folder, "missing"),
        };

        await expect(findCommand(options)).resolves.toBe(process.execPath);
        await expect(runCommand(options)).resolves.toMatchObject({
            reason: "directoryNotFound",
        });
    });

    it("finds nothing for a missing, empty or impossible name", async () => {
        for (const command of ["no-such-tool", "", "a\0b", "./no-such-tool"]) {
            await expect(findCommand({ command })).resolves.toBeUndefined();
        }
    });

    it("finds nothing without a PATH", async () => {
        await expect(
            findCommand({ command: "node", environment: { PATH: undefined } }),
        ).resolves.toBeUndefined();
    });

    it.runIf(isWindows)("adds the extensions Windows can start", async () => {
        const environment = withBin();

        await expect(
            findCommand({ command: "tool", environment }),
        ).resolves.toBe(path.join(folder, "bin", "tool.cmd"));
        await expect(
            findCommand({ command: "both", environment }),
        ).resolves.toBe(path.join(folder, "bin", "both.exe"));
        await expect(
            findCommand({
                command: "both",
                environment: withBin({ PathExt: ".CMD;.EXE" }),
            }),
        ).resolves.toBe(path.join(folder, "bin", "both.cmd"));
        await expect(
            findCommand({
                command: "both",
                environment: withBin({ PATHEXT: ".JS" }),
            }),
        ).resolves.toBe(path.join(folder, "bin", "both.exe"));
        await expect(
            findCommand({ command: "TOOL.CMD", environment }),
        ).resolves.toBe(path.join(folder, "bin", "TOOL.CMD"));
    });

    it.runIf(isWindows)(
        "skips a name with a trailing dot, a directory and other files",
        async () => {
            for (const command of [
                "tool.cmd.",
                "tool.cmd ",
                "a-directory",
                "plain.txt",
            ]) {
                await expect(
                    findCommand({ command, environment: withBin() }),
                ).resolves.toBeUndefined();
            }
        },
    );

    it.runIf(isWindows)(
        "does not search the current folder or relative PATH entries",
        async () => {
            await expect(
                findCommand({
                    command: "planted",
                    directory: folder,
                    environment: { PATH: `.;;"relative"` },
                }),
            ).resolves.toBeUndefined();
            await expect(
                findCommand({
                    command: ".\\planted",
                    directory: folder,
                }),
            ).resolves.toBe(path.join(folder, "planted.cmd"));
        },
    );

    it.runIf(isWindows)("passes over a link to nothing", async () => {
        const broken = path.join(folder, "broken");
        await mkdir(broken);
        // A junction needs no rights, unlike a symbolic link to a file.
        await symlink(
            path.join(folder, "nowhere"),
            path.join(broken, "both.exe"),
            "junction",
        );
        const environment = {
            PATH: [broken, path.join(folder, "bin")].join(";"),
        };

        await expect(
            findCommand({ command: "both.exe", environment }),
        ).resolves.toBe(path.join(folder, "bin", "both.exe"));
    });

    it.runIf(isWindows)("reads a quoted PATH entry", async () => {
        await expect(
            findCommand({
                command: "tool",
                environment: { Path: `"${path.join(folder, "bin")}"` },
            }),
        ).resolves.toBe(path.join(folder, "bin", "tool.cmd"));
    });

    it.skipIf(isWindows)("finds only an executable regular file", async () => {
        const environment = withBin();

        await expect(
            findCommand({ command: "tool", environment }),
        ).resolves.toBe(path.join(folder, "bin", "tool"));
        for (const command of ["plain.txt", "a-directory.cmd"]) {
            await expect(
                findCommand({ command, environment }),
            ).resolves.toBeUndefined();
        }
        await expect(
            findCommand({
                command: "tool",
                directory: path.join(folder, "bin"),
                environment: { PATH: ":" },
            }),
        ).resolves.toBe(path.join(folder, "bin", "tool"));
    });
});
