import { describe, expect, it } from "vitest";
import { createRestorationStream } from "./create-restoration-stream.js";

/** Writes the chunks through a stream and lists what comes out. */
async function run(
    stream: TransformStream<string, string>,
    chunks: string[],
): Promise<string[]> {
    const source = new ReadableStream<string>({
        start: (controller) => {
            for (const chunk of chunks) controller.enqueue(chunk);
            controller.close();
        },
    });
    const output: string[] = [];
    const sink = new WritableStream<string>({
        write: (chunk) => {
            output.push(chunk);
        },
    });
    await source.pipeThrough(stream).pipeTo(sink);

    return output;
}

const vault = Object.freeze({
    "[EMAIL_1]": "a@b.co",
    "[EMAIL_10]": "j@k.co",
});

describe("createRestorationStream", () => {
    it.each([
        [["Hi [EMA", "IL_1]!"], "Hi a@b.co!"],
        [["[EMAIL_1", "0] [", "EMAIL_1]"], "j@k.co a@b.co"],
        [["a [", "b"], "a [b"],
        [["open [EMAIL_1"], "open [EMAIL_1"],
        [["[", "x".repeat(200), "] end"], `[${"x".repeat(200)}] end`],
    ])("restores %j", async (chunks, expected) => {
        const output = await run(createRestorationStream({ vault }), chunks);
        expect(output.join("")).toBe(expected);
    });

    it("writes text without a bracket at once", async () => {
        const output = await run(createRestorationStream({ vault }), [
            "one ",
            "two",
        ]);
        expect(output).toEqual(["one ", "two"]);
    });
});
