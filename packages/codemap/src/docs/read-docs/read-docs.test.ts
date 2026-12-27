import { writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createDocsProject } from "../../../test/docs-project.js";
import { readDocs } from "./read-docs.js";

describe("readDocs", () => {
    it("reads a page with a byte order mark and CRLF like any other", async () => {
        const docsDirectory = path.join(await createDocsProject(), "docs");
        await writeFile(
            path.join(docsDirectory, "brain", "product.md"),
            "\uFEFF---\r\nid: product\r\n---\r\n`x` y\r\n",
        );
        const { docs } = await readDocs(docsDirectory);

        expect(docs.find((doc) => doc.kind === "product")).toEqual({
            kind: "product",
            path: "brain/product.md",
            modulePath: "",
            text: "---\nid: product\n---\n`x` y\n",
            maskedText: "---\nid: product\n---\n    y\n",
            docsPath: "docs",
            frontmatter: { kind: "frontmatter", values: { id: "product" } },
        });
    });
});
