import { parseDocument } from "yaml";
import { hasAnchorOrAlias } from "../../utils/yaml-anchors.util.js";
import type { FrontmatterResultType } from "./read-frontmatter.type.js";

/** Reads the YAML frontmatter a page starts with, between two `---` lines. */
export function readFrontmatter(text: string): FrontmatterResultType {
    const [, yaml] = /^---[ \t]*\n([\s\S]*?)^---[ \t]*$/mu.exec(text) ?? [];
    if (yaml === undefined || !text.startsWith("---")) {
        return { kind: "problem", message: "there is no frontmatter" };
    }

    const document = parseDocument(
        yaml.replaceAll(/^[ \t]+/gmu, (indent) =>
            indent.replaceAll("\t", "    "),
        ),
    );

    const [error] = document.errors;
    if (error !== undefined) {
        const [reason] = error.message.split("\n");
        return {
            kind: "problem",
            message: `the frontmatter is not valid YAML: ${reason}`,
        };
    }

    if (hasAnchorOrAlias(document)) {
        return {
            kind: "problem",
            message:
                "the frontmatter uses a YAML anchor, alias or merge key, which docs do not allow",
        };
    }

    const values: unknown = document.toJS();
    if (
        typeof values !== "object" ||
        values === null ||
        Array.isArray(values)
    ) {
        return {
            kind: "problem",
            message: "the frontmatter is not a list of keys and values",
        };
    }

    return {
        kind: "frontmatter",
        values: values as Readonly<Record<string, unknown>>,
    };
}
