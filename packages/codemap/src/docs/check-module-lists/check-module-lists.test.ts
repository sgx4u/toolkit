import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDocsProject, editDoc } from "../../../test/docs-project.js";
import { readDocs } from "../read-docs/read-docs.js";
import { checkModuleLists } from "./check-module-lists.js";

const brain = "brain/README.md";
const api = "brain/modules/api/README.md";

describe("checkModuleLists", () => {
    it.each<[string, string, (text: string) => string, string[]]>([
        ["the valid docs", brain, (text) => `${text}\n`, []],
        [
            "a module that is not in the Modules list",
            brain,
            (text) => text.replace("./modules/bookmarks/README.md", "x.md"),
            ["the Modules list does not link the module bookmarks"],
        ],
        [
            "a sub-module that is not in its parent's list",
            api,
            (text) => text.replace("./auth/README.md", "x.md"),
            ["the Sub-modules list does not link the module api/auth"],
        ],
        [
            "a listed module without a folder",
            brain,
            (text) =>
                text.replace(
                    '<h2 id="modules">📦 Modules</h2>\n',
                    '<h2 id="modules">📦 Modules</h2>\n\n[x](./modules/shop/README.md)',
                ),
            ["the Modules list links the module shop, which has no README.md"],
        ],
    ])("reports %s", async (_, file, edit, messages) => {
        const project = await createDocsProject();
        await editDoc(project, file, edit);
        const { docs } = await readDocs(path.join(project, "docs"));
        expect(checkModuleLists(docs)).toEqual(
            messages.map((message) => ({ path: file, message })),
        );
    });
});
