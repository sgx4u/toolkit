import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { checkChapters } from "../check-chapters/check-chapters.js";
import { checkDecisionBadges } from "../check-decision-badges/check-decision-badges.js";
import { checkGeneratedBlocks } from "../check-generated-blocks/check-generated-blocks.js";
import { checkHeaderBadges } from "../check-header-badges/check-header-badges.js";
import { checkLinks } from "../check-links/check-links.js";
import { checkModuleLists } from "../check-module-lists/check-module-lists.js";
import { checkReferences } from "../check-references/check-references.js";
import { collectReferences } from "../collect-references/collect-references.js";
import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import { readDecisions } from "../read-decisions/read-decisions.js";
import { readDocs } from "../read-docs/read-docs.js";
import type { DocType } from "../read-docs/read-docs.type.js";
import { readGraphIds } from "../read-graph-ids/read-graph-ids.js";
import { readRepositoryUrl } from "../read-repository-url/read-repository-url.js";
import { validateFrontmatter } from "../validate-frontmatter/validate-frontmatter.js";
import { validateSections } from "../validate-sections/validate-sections.js";
import type { CheckDocsResultType } from "./check-docs.type.js";
import { createPathFinder } from "./path-finder.js";

/**
 * Checks a docs folder against the docs standard's module layout: file and
 * folder names, frontmatter, ids, references, badges, decision sections, open
 * questions, generated blocks, module lists, manual chapters and links.
 */
export async function checkDocs(options: {
    docsDirectory: string;
    configPath: string;
    /** The `--docs` a suggested command repeats, with its leading space. */
    docsOption?: string;
}): Promise<CheckDocsResultType> {
    const { docsDirectory, configPath, docsOption } = options;
    const { docs, docsPath, findings } = await readDocs(docsDirectory);
    const pathExists = createPathFinder(docsDirectory);
    const references = await checkReferences({
        references: collectReferences(docs),
        pathExists,
        graphIds: await readGraphIds(configPath),
    });

    const all: DocsFindingType[] = [
        ...findings,
        ...docs.flatMap((doc) =>
            validateFrontmatter(doc).map((message) => ({
                path: doc.path,
                message,
            })),
        ),
        ...findRepeatedIds(docs),
        ...references.findings,
        ...docs.flatMap(checkHeaderBadges),
        ...docs.flatMap(validateSections),
        ...checkDecisionBadges(docs.flatMap(readDecisions)),
        ...checkModuleLists(docs),
        ...checkGeneratedBlocks({
            docs,
            docsOption,
            repositoryUrl: await readRepositoryUrl(docsDirectory),
        }),
        ...(await checkChapters({ docsDirectory, docsPath })),
        ...(await checkLinks({ docsDirectory, docsPath, pathExists })),
    ];

    all.sort(
        // A stable sort, so findings on one line keep the order they were found in.
        (left, right) =>
            compareCodeUnits(left.path, right.path) ||
            (left.line ?? 0) - (right.line ?? 0),
    );

    return { findings: all, notices: references.notices };
}

/** A finding for each page whose `id` an earlier page has. */
function findRepeatedIds(docs: readonly DocType[]): DocsFindingType[] {
    const pathsById = new Map<string, string>();

    return docs.flatMap(({ frontmatter, path }) => {
        const id =
            frontmatter.kind === "frontmatter"
                ? frontmatter.values.id
                : undefined;
        if (typeof id !== "string") {
            return [];
        }

        const firstPath = pathsById.get(id);
        if (firstPath === undefined) {
            pathsById.set(id, path);
            return [];
        }

        return [
            { path, message: `the id "${id}" is already used by ${firstPath}` },
        ];
    });
}
