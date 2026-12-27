import { describe, expect, it } from "vitest";
import { readChunks } from "./read-chunks.util.js";

describe("readChunks", () => {
    it("reads an async iterable", async () => {
        async function* source() {
            yield "a";
            yield "b";
        }
        const chunks = [];
        for await (const chunk of readChunks(source())) chunks.push(chunk);

        expect(chunks).toEqual(["a", "b"]);
    });

    it("cancels a ReadableStream that is left early", async () => {
        let isCancelled = false;
        const source = new ReadableStream<string>({
            start(controller) {
                controller.enqueue("a");
            },
            cancel() {
                isCancelled = true;
            },
        });
        for await (const chunk of readChunks(source)) {
            expect(chunk).toBe("a");
            break;
        }

        expect(isCancelled).toBe(true);
    });

    it("reads bytes as UTF-8, a character split between two chunks", async () => {
        const bytes = new TextEncoder().encode("aé€😀");
        async function* source() {
            for (const byte of bytes) yield Uint8Array.of(byte);
        }
        let text = "";
        for await (const chunk of readChunks(source())) text += chunk;

        expect(text).toBe("aé€😀");
    });

    it("marks a character that the source cut off", async () => {
        async function* source() {
            yield new TextEncoder().encode("é").subarray(0, 1);
        }
        let text = "";
        for await (const chunk of readChunks(source())) text += chunk;

        expect(text).toBe("\uFFFD");
    });
});
