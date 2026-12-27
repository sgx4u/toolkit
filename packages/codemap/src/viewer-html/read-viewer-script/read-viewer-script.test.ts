import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, it, vi } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";

// Every other test gets the script from the setup file.
vi.unmock("./read-viewer-script.js");

it("reads viewer/viewer.js beside the running code, and fails without it", async () => {
    const { readViewerScript } = await import("./read-viewer-script.js");
    const directory = await createTemporaryDirectory();
    await writeFiles(directory, { "viewer/viewer.js": "run();" });
    const from = (folder: string): string =>
        pathToFileURL(path.join(folder, "cli.js")).href;

    expect(await readViewerScript(from(directory))).toBe("run();");
    await expect(
        readViewerScript(from(path.join(directory, "viewer"))),
    ).rejects.toThrow("ENOENT");
});
