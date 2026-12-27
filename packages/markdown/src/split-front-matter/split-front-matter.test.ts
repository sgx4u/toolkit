import { describe, expect, it } from "vitest";
import { extractHeadings } from "../extract-headings/extract-headings.js";
import { splitFrontMatter } from "./split-front-matter.js";

describe("splitFrontMatter", () => {
    it("splits YAML and TOML front matter", () => {
        expect(splitFrontMatter("---\ntitle: x\n---\n# A")).toEqual({
            frontMatter: "title: x\n",
            body: "# A",
            format: "yaml",
        });
        expect(splitFrontMatter('+++\ntitle = "x"\n+++\n# A')).toEqual({
            frontMatter: 'title = "x"\n',
            body: "# A",
            format: "toml",
        });
        expect(splitFrontMatter("# A")).toEqual({
            frontMatter: undefined,
            body: "# A",
            format: undefined,
        });
        expect(splitFrontMatter("\uFEFF---\ntitle: x\n---\n# A")).toEqual({
            frontMatter: "title: x\n",
            body: "# A",
            format: "yaml",
        });
    });

    it("agrees with extractHeadings on the YAML rule", () => {
        const samples = [
            "---\ntitle: x\n# note\n---\n# A",
            "---\n# note\ntitle: x\n---\n# A",
            "---\n\ntitle: x\n---\n# A",
            "---\n  # note\ntitle: x\n---\n# A",
            "---\n\n# A\n\nNote: x\n\n---",
            "---\n\n# A\n\n---",
        ];
        for (const sample of samples) {
            const split = splitFrontMatter(sample);
            const headings = extractHeadings(sample);
            if (split.frontMatter === undefined) {
                expect(extractHeadings(sample)).toEqual(headings);
            } else {
                expect(extractHeadings(split.body)).toEqual(headings);
            }
        }
    });
});
