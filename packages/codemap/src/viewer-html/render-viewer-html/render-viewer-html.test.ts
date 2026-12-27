import { createHash } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import type { PositionedGraphType } from "../../graph/layout-graph/layout-graph.type.js";
import { renderViewerHtml } from "./render-viewer-html.js";

const graph: PositionedGraphType = {
    project: {
        name: 'Shelf & "Co"',
        root: "project:root",
        summary: "Keeps </script><!--<b>bookmarks</b>.",
    },
    layers: { "project:root": { nodes: [], edges: [] } },
};

/** The text between the tags of the element that starts with `opening`. */
function readElement(html: string, opening: string): string {
    const start = html.indexOf(opening) + opening.length;
    return html.slice(start, html.indexOf("</script>", start));
}

describe("renderViewerHtml", () => {
    it("loads nothing from outside the file", () => {
        const html = renderViewerHtml({
            graph,
            script: inject("viewerScript"),
        });
        expect(html).not.toMatch(
            /(?:\bsrc|\bhref|\bimport|\bfetch)\s*[=(]?\s*["'`(]?\s*(?:https?:)?\/\//iu,
        );
        expect(html).not.toMatch(/<link\b|<script[^>]*\ssrc\b/iu);
        expect(html).toContain("default-src 'none'");
        expect(html).not.toContain("connect-src");
        expect(html).toContain("The Cytoscape Consortium");
        expect(
            renderViewerHtml({ graph, script: inject("viewerScript") }),
        ).toBe(html);
    });

    it("allows only its own script, by the hash of the exact text", () => {
        const html = renderViewerHtml({
            graph,
            script: 'run("</script>", "<!--", "<b>");',
        });
        const script = readElement(html, "<script>");

        expect(script).toBe('\nrun("\\x3c/script>", "\\x3c!--", "<b>");\n');
        expect(html).toContain(
            `script-src 'sha256-${createHash("sha256").update(script).digest("base64")}'`,
        );
    });

    it("escapes the project's name and summary, and keeps the data intact", () => {
        const html = renderViewerHtml({ graph, script: "" });
        expect(html).toContain("<h1>Shelf &amp; &quot;Co&quot;</h1>");
        expect(html).toContain(
            "<p>Keeps &lt;/script&gt;&lt;!--&lt;b&gt;bookmarks&lt;/b&gt;.</p>",
        );

        const data = readElement(html, 'id="graph-data">');
        expect(data).not.toContain("<");
        expect(JSON.parse(data)).toEqual(graph);
    });

    it("leaves the summary out when the project has none", () => {
        const { name, root } = graph.project;
        expect(
            renderViewerHtml({
                graph: { ...graph, project: { name, root } },
                script: "",
            }),
        ).not.toContain("<p>");
    });
});
