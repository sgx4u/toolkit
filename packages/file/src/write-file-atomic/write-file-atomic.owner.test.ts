import type { Stats } from "node:fs";
import { open, stat } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { writeFileAtomic } from "./write-file-atomic.js";

// Another user's file needs a second user, so the calls that see one are faked.
vi.mock("node:fs/promises", () => ({
    access: vi.fn(),
    lstat: vi.fn(async () => ({ isSymbolicLink: () => false })),
    open: vi.fn(),
    readlink: vi.fn(),
    realpath: vi.fn(async (file: string) => file),
    rename: vi.fn(),
    stat: vi.fn(),
    unlink: vi.fn(async () => undefined),
}));

const platform = process.platform;

beforeAll(() => {
    Object.defineProperty(process, "platform", { value: "linux" });
});

afterAll(() => {
    Object.defineProperty(process, "platform", { value: platform });
});

/**
 * Writes over a `0o6770` file of user 1 and group 2, as user 3 of group 4, who
 * may set the given owners, and returns the mode the new file gets.
 */
async function write(allowed: string[], code = "EPERM") {
    const chmod = vi.fn();
    const chown = vi.fn(async (uid: number, gid: number) => {
        if (!allowed.includes(`${uid}:${gid}`)) {
            throw Object.assign(new Error(code), { code });
        }
    });
    vi.mocked(stat).mockResolvedValue({
        uid: 1,
        gid: 2,
        mode: 0o106770,
        isFile: () => true,
        isDirectory: () => false,
    } as Stats);
    vi.mocked(open).mockResolvedValue({
        stat: async () => ({ uid: 3, gid: 4 }),
        writeFile: vi.fn(),
        close: vi.fn(),
        chown,
        chmod,
    } as never);
    await writeFileAtomic({ path: "/a", data: "a", isFlushed: false });

    return chmod.mock.calls[0]?.[0] as number;
}

describe("writeFileAtomic over the file of another user", () => {
    it("keeps the owner, the group and the mode when it may", async () => {
        await expect(write(["1:2"])).resolves.toBe(0o6770);
    });

    it("keeps the group when the owner cannot be kept", async () => {
        await expect(write(["3:2"])).resolves.toBe(0o2770);
    });

    it("gives another group no access when the group cannot be kept", async () => {
        await expect(write([])).resolves.toBe(0o700);
    });

    it("rejects when the owner cannot be set for another reason", async () => {
        await expect(write([], "EIO")).rejects.toMatchObject({ code: "EIO" });
    });
});
