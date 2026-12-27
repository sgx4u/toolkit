import path from "node:path";
import { describe, expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { findSourceFolders } from "./find-source-folders.js";

describe("findSourceFolders", () => {
    it("names a folder that holds TypeScript in any package", async () => {
        const root = await createTemporaryDirectory();
        await writeFiles(root, {
            "a/lib/types.d.ts": "",
            "a/lib/node_modules/dep/index.ts": "",
            "b/components/deep/card.tsx": "",
        });

        expect(
            await findSourceFolders([
                path.join(root, "a"),
                path.join(root, "b"),
            ]),
        ).toEqual(["components"]);
    });
});
