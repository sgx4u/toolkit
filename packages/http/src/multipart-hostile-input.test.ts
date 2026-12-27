import { describe, expect, it } from "vitest";
import { readMultipart } from "./index.js";

/**
 * Long bodies made to be slow to search finish in time. A reading whose time
 * grows with the square of the length takes far longer than the limit.
 */

const timeLimitMs = 10_000;
const encoder = new TextEncoder();
const boundary = "b".repeat(70);
const contentType = `multipart/form-data; boundary=${boundary}`;
const head = `--${boundary}\r\nContent-Disposition: form-data; name="f"; filename="a"`;

/** A file of `content` repeated until it is `length` bytes long. */
function fileOf(content: string, length: number): Uint8Array {
    const repeated = content.repeat(Math.ceil(length / content.length));

    return encoder.encode(`${head}\r\n\r\n${repeated}\r\n--${boundary}--`);
}

/** The bytes in chunks of `size`. */
function chunksOf(bytes: Uint8Array, size: number): Uint8Array[] {
    return Array.from({ length: Math.ceil(bytes.length / size) }, (_, index) =>
        bytes.subarray(index * size, (index + 1) * size),
    );
}

/** The length of the content of every file, and how long reading took. */
async function measure(
    source: Uint8Array | Uint8Array[],
    maximumHeaderSize = 16 * 1024,
) {
    const started = performance.now();
    let size = 0;
    for await (const part of readMultipart({
        source,
        contentType,
        maximumTotalSize: Infinity,
        maximumHeaderSize,
    })) {
        if (part.type === "file") {
            for await (const chunk of part.stream) size += chunk.length;
        }
    }

    return { size, time: performance.now() - started };
}

describe("hostile input", () => {
    it.each([
        ["CRs", "\r"],
        ["line ends", "\r\n"],
        ["near delimiters", `\r\n--${boundary.slice(1)}`],
        ["delimiters with more text", `\r\n--${boundary}x`],
    ])(
        "reads 50 MB of %s in time",
        async (_what, content) => {
            const source = fileOf(content, 50_000_000);
            const { size, time } = await measure(chunksOf(source, 65_536));

            expect(size).toBeGreaterThanOrEqual(50_000_000);
            expect(time).toBeLessThan(timeLimitMs);
        },
        30_000,
    );

    it("reads many spaces after a delimiter one byte at a time", async () => {
        const source = fileOf(`\r\n--${boundary}${" ".repeat(150_000)}x`, 1);
        const { size, time } = await measure(chunksOf(source, 1), 200_000);

        expect(size).toBeGreaterThan(150_000);
        expect(time).toBeLessThan(timeLimitMs);
    }, 60_000);

    it.each([
        ["content", fileOf("\r\n--", 100_000)],
        [
            "headers",
            encoder.encode(
                `${head}\r\nX-Long: ${"a".repeat(16_000)}\r\n\r\n\r\n--${boundary}--`,
            ),
        ],
        [
            "folded headers",
            encoder.encode(
                `${head}\r\nX-Long: a${"\r\n a".repeat(4000)}\r\n\r\n\r\n--${boundary}--`,
            ),
        ],
        [
            "delimiter spaces",
            encoder.encode(
                `--${boundary}${" ".repeat(16_000)}\r\nContent-Disposition: form-data; name="a"\r\n\r\n\r\n--${boundary}--`,
            ),
        ],
        [
            "escaped quotes",
            encoder.encode(
                `${head}; x="${'\\"   '.repeat(3000)}"\r\n\r\n\r\n--${boundary}--`,
            ),
        ],
        [
            "semicolons",
            encoder.encode(
                `${head}${";".repeat(16_000)}\r\n\r\n\r\n--${boundary}--`,
            ),
        ],
    ])("reads long %s one byte at a time", async (_what, source) => {
        const { time } = await measure(chunksOf(source, 1));

        expect(time).toBeLessThan(timeLimitMs);
    });
});
