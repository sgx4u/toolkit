import { execFileSync } from "node:child_process";
import { createReadStream } from "node:fs";
import {
    chmod,
    link,
    mkdir,
    mkdtemp,
    open,
    readdir,
    readFile,
    readlink,
    realpath,
    rm,
    stat,
    symlink,
    writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { writeFileAtomic } from "./write-file-atomic.js";

const isWindows = process.platform === "win32";
/** Windows asks for a right before it makes a link to a file. */
const canLinkFiles = await checkFileLinks();

let folder = "";

beforeEach(async () => {
    folder = await realpath(
        await mkdtemp(path.join(tmpdir(), "write file atomic ")),
    );
});

afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
});

/** The path of `name` in the folder of the test. */
function at(name: string): string {
    return path.join(folder, name);
}

/** Whether this process may make a symbolic link to a file. */
async function checkFileLinks(): Promise<boolean> {
    const probe = await mkdtemp(path.join(tmpdir(), "write file atomic "));
    try {
        await symlink("a", path.join(probe, "b"), "file");

        return true;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EPERM") throw error;

        return false;
    } finally {
        await rm(probe, { recursive: true, force: true });
    }
}

describe("writeFileAtomic", () => {
    it("writes text, bytes and an empty file", async () => {
        await writeFileAtomic({ path: at("a"), data: "h\u00e9 \u{1F600}" });
        await writeFileAtomic({
            path: at("b"),
            data: new Uint8Array([0, 255]),
        });
        await writeFileAtomic({ path: at("c"), data: "" });

        expect(await readFile(at("a"), "utf8")).toBe("h\u00e9 \u{1F600}");
        expect([...(await readFile(at("b")))]).toEqual([0, 255]);
        expect((await stat(at("c"))).size).toBe(0);
        expect(await readdir(folder)).toEqual(["a", "b", "c"]);
    });

    it("rejects a name that is too long before data is read", async () => {
        let isRead = false;
        const data = (async function* () {
            isRead = true;
            yield "a";
        })();

        await expect(
            writeFileAtomic({ path: at("a".repeat(256)), data }),
        ).rejects.toMatchObject({ code: "ENAMETOOLONG" });
        expect(isRead).toBe(false);
        expect(await readdir(folder)).toEqual([]);
    });

    it("replaces a file, also without flushing", async () => {
        await writeFile(at("a"), "a long old text");

        await writeFileAtomic({ path: at("a"), data: "new", isFlushed: false });

        expect(await readFile(at("a"), "utf8")).toBe("new");
    });

    it("writes an async iterable and a stream piece by piece", async () => {
        async function* pieces() {
            yield "one ";
            yield new Uint8Array(Buffer.from("two"));
        }

        await writeFileAtomic({ path: at("a"), data: pieces() });
        await writeFileAtomic({
            path: at("b"),
            data: Readable.from(["x", "y"]),
        });

        expect(await readFile(at("a"), "utf8")).toBe("one two");
        expect(await readFile(at("b"), "utf8")).toBe("xy");
    });

    it("keeps the target and leaves no temporary file when data fails", async () => {
        await writeFile(at("a"), "old");
        async function* failing() {
            yield "half";
            throw new Error("source broke");
        }

        await expect(
            writeFileAtomic({ path: at("a"), data: failing() }),
        ).rejects.toThrow("source broke");

        expect(await readFile(at("a"), "utf8")).toBe("old");
        expect(await readdir(folder)).toEqual(["a"]);
    });

    it("shows a reader the old content or the new, never a part", async () => {
        const texts = ["a".repeat(200_000), "b".repeat(300_000)];
        await writeFile(at("a"), texts[0]!);
        let isDone = false;
        const seen = new Set<string>();
        const reader = (async () => {
            while (!isDone) {
                try {
                    seen.add(await readFile(at("a"), "utf8"));
                } catch (error) {
                    // Windows can refuse to open, or for a moment not find, a
                    // file that is being replaced.
                    const { code = "" } = error as NodeJS.ErrnoException;
                    const codes = ["EPERM", "EBUSY", "ENOENT"];
                    if (!isWindows || !codes.includes(code)) throw error;
                }
                // Without a pause, a reader can keep Windows from replacing the
                // file for longer than the write tries again.
                await new Promise((resolve) => setTimeout(resolve, 1));
            }
        })();

        for (let turn = 1; turn <= 200; turn += 1) {
            await writeFileAtomic({
                path: at("a"),
                data: texts[turn % 2]!,
                isFlushed: false,
            });
        }
        isDone = true;
        await reader;

        expect(seen.size).toBeGreaterThan(0);
        for (const text of seen) expect(texts.includes(text)).toBe(true);
    }, 60_000);

    it("runs the calls for one path in the order they were made", async () => {
        async function* slow() {
            await new Promise((resolve) => setTimeout(resolve, 50));
            yield "first";
        }

        await Promise.all([
            writeFileAtomic({ path: at("a"), data: slow() }),
            writeFileAtomic({ path: at("a"), data: "second" }),
        ]);

        expect(await readFile(at("a"), "utf8")).toBe("second");
    });

    it("rejects with the error of Node for a missing folder", async () => {
        await expect(
            writeFileAtomic({ path: at("missing/a.txt"), data: "a" }),
        ).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("rejects an empty path", async () => {
        await expect(
            writeFileAtomic({ path: "", data: "a" }),
        ).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("refuses a folder and a path that ends in a separator", async () => {
        await mkdir(at("sub"));

        await expect(
            writeFileAtomic({ path: at("sub"), data: "a" }),
        ).rejects.toMatchObject({ code: "EISDIR" });
        await expect(
            writeFileAtomic({ path: `${at("new")}/`, data: "a" }),
        ).rejects.toThrow(RangeError);
        expect(await readdir(folder)).toEqual(["sub"]);
    });

    it("rejects a stream that was read to its end", async () => {
        await writeFile(at("a"), "old");
        const data = Readable.from(["new"]);
        await writeFileAtomic({ path: at("b"), data });

        await expect(writeFileAtomic({ path: at("a"), data })).rejects.toThrow(
            /^writeFileAtomic: data must be/u,
        );
        expect(await readFile(at("a"), "utf8")).toBe("old");
    });

    it("rejects with the error of a stream that fails", async () => {
        await expect(
            writeFileAtomic({
                path: at("a"),
                data: createReadStream(at("missing")),
            }),
        ).rejects.toMatchObject({
            code: "ENOENT",
            path: at("missing"),
        });
        expect(await readdir(folder)).toEqual([]);
    });

    it.each([
        ["a missing folder", "missing/a"],
        ["an empty path", ""],
        ["a path that ends in a separator", "a/"],
    ])("destroys the stream when %s rejects", async (_name, name) => {
        const data = createReadStream(at("missing source"));

        await expect(
            writeFileAtomic({ path: name && `${folder}/${name}`, data }),
        ).rejects.toThrow();
        // The error of the stream must not end the process.
        await new Promise((resolve) => setTimeout(resolve, 50));

        expect(data.destroyed).toBe(true);
    });

    it("leaves a file that may not be written", async () => {
        await writeFile(at("a"), "old");
        await chmod(at("a"), 0o444);
        // The superuser may write any file, as with `writeFile`.
        if (process.getuid?.() === 0) return;

        await expect(
            writeFileAtomic({ path: at("a"), data: "new" }),
        ).rejects.toMatchObject({
            code: expect.stringMatching(/^E(ACCES|PERM)$/u),
        });

        expect(await readFile(at("a"), "utf8")).toBe("old");
        expect(await readdir(folder)).toEqual(["a"]);
        await chmod(at("a"), 0o666);
    });

    it("breaks a hard link, so the other name keeps the old content", async () => {
        await writeFile(at("a"), "old");
        await link(at("a"), at("b"));

        await writeFileAtomic({ path: at("a"), data: "new" });

        expect(await readFile(at("b"), "utf8")).toBe("old");
    });

    it("takes a path relative to the current folder", async () => {
        const name = path.relative(process.cwd(), at("a"));

        await writeFileAtomic({ path: name, data: "a" });

        expect(await readFile(at("a"), "utf8")).toBe("a");
    });

    it("writes below a linked folder", async () => {
        await mkdir(at("real"));
        await symlink(at("real"), at("shortcut"), "junction");

        await writeFileAtomic({ path: at("shortcut/a"), data: "a" });

        expect(await readFile(at("real/a"), "utf8")).toBe("a");
    });

    it.runIf(canLinkFiles)(
        "writes the file a link names and keeps the link",
        async () => {
            await mkdir(at("sub"));
            await writeFile(at("sub/real"), "old");
            await symlink(path.join("sub", "real"), at("first"), "file");
            await symlink("first", at("second"), "file");

            await writeFileAtomic({ path: at("second"), data: "new" });

            expect(await readFile(at("sub/real"), "utf8")).toBe("new");
            expect(await readlink(at("second"))).toBe("first");
            expect(await readlink(at("first"))).toBe(path.join("sub", "real"));
        },
    );

    it.runIf(canLinkFiles)("makes the file a dangling link names", async () => {
        await symlink("later", at("a"), "file");

        await writeFileAtomic({ path: at("a"), data: "made" });

        expect(await readFile(at("later"), "utf8")).toBe("made");
        expect(await readlink(at("a"))).toBe("later");
    });

    it.runIf(canLinkFiles)("rejects links that go in a circle", async () => {
        await symlink("b", at("a"), "file");
        await symlink("a", at("b"), "file");

        await expect(
            writeFileAtomic({ path: at("a"), data: "x" }),
        ).rejects.toMatchObject({ code: "ELOOP" });
    });

    it.runIf(!isWindows)("keeps the mode of the file", async () => {
        await writeFile(at("a"), "old");
        await chmod(at("a"), 0o751);

        await writeFileAtomic({ path: at("a"), data: "new" });

        expect((await stat(at("a"))).mode & 0o7777).toBe(0o751);
    });

    it.runIf(!isWindows)(
        "sets a given mode as it is and else follows the umask",
        async () => {
            const before = process.umask();
            await writeFile(at("plain"), "a");

            await writeFileAtomic({ path: at("a"), data: "a", mode: 0o666 });
            await writeFileAtomic({ path: at("b"), data: "a" });

            expect((await stat(at("a"))).mode & 0o777).toBe(0o666);
            expect((await stat(at("b"))).mode & 0o777).toBe(0o666 & ~before);
        },
    );

    it.runIf(!isWindows)("refuses a pipe", async () => {
        execFileSync("mkfifo", [at("pipe")]);

        await expect(
            writeFileAtomic({ path: at("pipe"), data: "a" }),
        ).rejects.toThrow("is not a file");
    });

    it.runIf(isWindows)(
        "waits for a target that is held open to be closed",
        async () => {
            await writeFile(at("a"), "old");
            const handle = await open(at("a"), "r");
            const closing = new Promise((resolve) =>
                setTimeout(resolve, 200),
            ).then(() => handle.close());

            await writeFileAtomic({ path: at("a"), data: "new" });
            await closing;

            expect(await readFile(at("a"), "utf8")).toBe("new");
        },
    );

    it.runIf(isWindows)(
        "gives up on a target that stays open and removes its file",
        async () => {
            await writeFile(at("a"), "old");
            const handle = await open(at("a"), "r");

            const started = performance.now();
            await expect(
                writeFileAtomic({ path: at("a"), data: "new" }),
            ).rejects.toMatchObject({ code: "EPERM" });
            await handle.close();

            expect(performance.now() - started).toBeGreaterThan(1500);
            expect(await readdir(folder)).toEqual(["a"]);
        },
        20_000,
    );
});
