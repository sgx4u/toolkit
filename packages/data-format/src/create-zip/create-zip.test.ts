import { describe, expect, it } from "vitest";
import { readZip } from "../read-zip/read-zip.js";
import { createZip } from "./create-zip.js";

const limits = { maximumSize: 10_000_000, maximumFiles: 100 };

describe("createZip", () => {
    it("writes files that readZip gives back", async () => {
        const files = [
            { path: "a.txt", content: "hello ".repeat(100) },
            {
                path: "dir/sub/résumé.pdf",
                content: new Uint8Array([0, 1, 2, 255]),
                modifiedAt: new Date(2026, 4, 17, 13, 45, 30),
            },
            { path: "кир/blob.txt", content: new Blob(["blob"]) },
            { path: "empty", content: "" },
        ];

        const result = await readZip({
            bytes: await createZip({ files }),
            ...limits,
        });

        expect(result).toEqual({
            isValid: true,
            files: [
                {
                    path: "a.txt",
                    content: new TextEncoder().encode("hello ".repeat(100)),
                    modifiedAt: new Date(1980, 0, 1),
                },
                {
                    path: "dir/sub/résumé.pdf",
                    content: new Uint8Array([0, 1, 2, 255]),
                    modifiedAt: new Date(2026, 4, 17, 13, 45, 30),
                },
                {
                    path: "кир/blob.txt",
                    content: new TextEncoder().encode("blob"),
                    modifiedAt: new Date(1980, 0, 1),
                },
                {
                    path: "empty",
                    content: new Uint8Array(),
                    modifiedAt: new Date(1980, 0, 1),
                },
            ],
        });
    });

    it("writes the bytes that Python, unzip and Expand-Archive open", async () => {
        const bytes = await createZip({
            files: [
                {
                    path: "é/a.txt",
                    content: "hi",
                    modifiedAt: new Date(2026, 4, 17, 13, 45, 30),
                },
            ],
        });
        const hex = Array.from(bytes, (byte) =>
            byte.toString(16).padStart(2, "0"),
        ).join("");

        expect(hex).toBe(
            [
                // The file: its header, name and content.
                "504b0304140000080000af6db15cac2a93d802000000020000000800",
                "0000c3a92f612e7478746869",
                // Its line in the list at the end.
                "504b01021400140000080000af6db15cac2a93d80200000002000000",
                "080000000000000000000000000000000000c3a92f612e747874",
                // The end record.
                "504b0506000000000100010036000000280000000000",
            ].join(""),
        );
    });

    it("compresses what gets smaller and stores the rest", async () => {
        const text = await createZip({
            files: [{ path: "a", content: "a".repeat(1000) }],
        });
        const short = await createZip({
            files: [{ path: "a", content: "a" }],
        });

        expect(text[8]).toBe(8);
        expect(text.length).toBeLessThan(200);
        expect(short[8]).toBe(0);
    });

    it("gives the same bytes for the same files and changes no input", async () => {
        const content = new Uint8Array(100).fill(7);
        const files = Object.freeze([Object.freeze({ path: "a", content })]);

        expect(await createZip({ files })).toEqual(await createZip({ files }));
        expect(content).toEqual(new Uint8Array(100).fill(7));
    });

    it("writes a view of a larger buffer only", async () => {
        const holder = new TextEncoder().encode("..body..");
        const result = await readZip({
            bytes: await createZip({
                files: [{ path: "a", content: holder.subarray(2, 6) }],
            }),
            ...limits,
        });

        expect(result.isValid && result.files[0]!.content).toEqual(
            new TextEncoder().encode("body"),
        );
    });

    it.each(["", "/a", "../a", "a/", "a\\b", "C:/a", "./a"])(
        "refuses the path %j",
        async (path) => {
            await expect(
                createZip({ files: [{ path, content: "" }] }),
            ).rejects.toThrow(
                `createZip: path must be a relative file path with "/" between folders and no "." or ".." part, received ${JSON.stringify(path)}`,
            );
        },
    );

    it("refuses one path twice", async () => {
        const file = { path: "a", content: "" };

        await expect(createZip({ files: [file, file] })).rejects.toThrow(
            'createZip: path must be used by one file only, received "a" twice',
        );
    });

    it.each([
        ["a", "a/b"],
        ["a/b/c", "a/b"],
    ])("refuses %j and %j, a file that is also a folder", async (a, b) => {
        const files = [a, b].map((path) => ({ path, content: "" }));

        await expect(createZip({ files })).rejects.toThrow(
            /^createZip: path must not be both a file and a folder, received "a(\/b)?"$/,
        );
    });

    it("refuses half of a two-part character", async () => {
        await expect(
            createZip({
                files: [{ path: "📄".slice(0, 1) + ".txt", content: "" }],
            }),
        ).rejects.toThrow('received "\\ud83d.txt"');
    });

    it("writes the most files and the longest path there can be", async () => {
        const files = Array.from({ length: 65_535 }, (_, index) => ({
            path: index === 0 ? "a".repeat(65_535) : String(index),
            content: "",
        }));

        const result = await readZip({
            bytes: await createZip({ files }),
            maximumSize: 1,
            maximumFiles: 65_535,
        });

        expect(result.isValid && result.files.length).toBe(65_535);
        expect(result.isValid && result.files[0]!.path).toBe(files[0]!.path);
    }, 60_000);

    it("writes a date in 2107, the last year there is", async () => {
        const modifiedAt = new Date(2107, 11, 31, 23, 59, 58);
        const result = await readZip({
            bytes: await createZip({
                files: [{ path: "a", content: "", modifiedAt }],
            }),
            ...limits,
        });

        expect(result.isValid && result.files[0]!.modifiedAt).toEqual(
            modifiedAt,
        );
    });

    it("refuses a path longer than 65,535 bytes", async () => {
        await expect(
            createZip({ files: [{ path: "a".repeat(65_536), content: "" }] }),
        ).rejects.toThrow(
            "createZip: path must be at most 65535 bytes, received 65536",
        );
    });

    it.each([new Date(1979, 11, 31), new Date(2108, 0, 1), new Date("x")])(
        "refuses the date %s",
        async (modifiedAt) => {
            await expect(
                createZip({
                    files: [{ path: "a", content: "", modifiedAt }],
                }),
            ).rejects.toThrow(
                "createZip: modifiedAt must be a date from 1980 to 2107",
            );
        },
    );

    it("refuses more files than a ZIP archive can count", async () => {
        const files = Array.from({ length: 65_536 }, (_, index) => ({
            path: String(index),
            content: "",
        }));

        await expect(createZip({ files })).rejects.toThrow(
            "createZip: files must be at most 65535 files, received 65536",
        );
    });

    it("refuses a file of 4 GB or more before reading it", async () => {
        // Only the size is looked at, so no such memory is needed.
        const size = Object.getOwnPropertyDescriptor(Blob.prototype, "size")!;
        Object.defineProperty(Blob.prototype, "size", {
            configurable: true,
            get: () => 2 ** 32,
        });
        try {
            await expect(
                createZip({ files: [{ path: "a", content: "" }] }),
            ).rejects.toThrow(
                "createZip: files must give an archive under 4 GB",
            );
        } finally {
            Object.defineProperty(Blob.prototype, "size", size);
        }
    });
});
