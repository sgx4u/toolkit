import { expect, it } from "vitest";
import { writeViewFile } from "../../graph/write-view-file/write-view-file.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { findViewDrift } from "./find-view-drift.js";

it("compares the stored inputs hash, and tells a missing view from an old one", async () => {
    const viewDirectory = await createTemporaryDirectory();
    const find = (): Promise<string | undefined> =>
        findViewDrift({ viewDirectory, inputsHash: "0123456789ab" });
    const write = (text: string): Promise<unknown> =>
        writeViewFile({ viewDirectory, name: "graph.json", text });

    expect(await find()).toBe("not built, run codemap build");

    for (const text of [
        '{"inputsHash":"ba9876543210"}',
        "{}",
        "null",
        "not JSON",
    ]) {
        await write(text);
        expect(await find()).toBe("out of date, run codemap build");
    }
    await write('{"inputsHash":"0123456789ab"}');

    expect(await find()).toBeUndefined();
});
