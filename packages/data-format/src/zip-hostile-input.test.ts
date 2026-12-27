import { describe, expect, it } from "vitest";
import { createZip } from "./create-zip/create-zip.js";
import { readZip } from "./read-zip/read-zip.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * input takes far longer than this.
 */
const timeLimitMs = 10_000;
const limits = { maximumSize: 1_000_000, maximumFiles: 100_000 };

describe("hostile input", () => {
    it.each([
        ["zeros", [0]],
        ["end record signatures", [0x50, 0x4b, 0x05, 0x06]],
        ["list signatures", [0x50, 0x4b, 0x01, 0x02]],
    ])("readZip finishes 1,000,000 bytes of %s", async (_, pattern) => {
        const bytes = Uint8Array.from(
            { length: 1_000_000 },
            (_unused, index) => pattern[index % pattern.length]!,
        );
        const started = performance.now();

        await expect(readZip({ bytes, ...limits })).resolves.toEqual({
            isValid: false,
            reason: "damaged",
        });
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });

    it("finishes 20,000 files and a long path of many folders", async () => {
        const files = Array.from({ length: 20_000 }, (_, index) => ({
            path: index === 0 ? "a/".repeat(30_000) + "a" : String(index),
            // Compressing a file waits for other threads, which says how busy the
            // machine is and not how the time grows, so only some have content.
            content: index % 100 === 0 ? "x" : "",
        }));
        const started = performance.now();

        const result = await readZip({
            bytes: await createZip({ files }),
            ...limits,
        });

        expect(result.isValid && result.files.length).toBe(20_000);
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    }, 30_000);

    it("works out the checksum of a name once for thousands of fields", async () => {
        const nameLength = 65_530;
        const fieldCount = 7_281;
        const entryLength = 46 + nameLength + fieldCount * 9;
        const entryCount = 20;
        const bytes = new Uint8Array(entryLength * entryCount + 22);
        const view = new DataView(bytes.buffer);
        for (let entry = 0; entry < entryCount; entry += 1) {
            const at = entry * entryLength;
            view.setUint32(at, 0x02014b50, true);
            view.setUint16(at + 28, nameLength, true);
            view.setUint16(at + 30, fieldCount * 9, true);
            bytes.fill(0x61, at + 46, at + 46 + nameLength);
            for (let field = 0; field < fieldCount; field += 1) {
                const start = at + 46 + nameLength + field * 9;
                view.setUint16(start, 0x7075, true);
                view.setUint16(start + 2, 5, true);
                view.setUint8(start + 4, 1);
            }
        }
        const end = entryLength * entryCount;
        view.setUint32(end, 0x06054b50, true);
        view.setUint16(end + 8, entryCount, true);
        view.setUint16(end + 10, entryCount, true);
        view.setUint32(end + 12, end, true);
        const started = performance.now();

        const result = await readZip({
            bytes,
            maximumSize: 1000,
            maximumFiles: 1,
        });

        expect(result.isValid).toBe(false);
        // It took 15 seconds when the checksum was worked out per field.
        expect(performance.now() - started).toBeLessThan(3000);
    }, 30_000);
});
