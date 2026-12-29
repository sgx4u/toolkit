import { MODULES_PATH } from "../../constants/docs.constants.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { findSection } from "../../utils/find-section.util.js";
import { listLinkedFiles } from "../extract-links/extract-links.js";
import type { DocType } from "../read-docs/read-docs.type.js";

/**
 * Puts the modules in the order the next-task rule searches them: the top-level
 * ones as the **Modules** list of `brain/README.md` links them, each followed
 * by its sub-modules as its own **Sub-modules** list links them.
 */
export function orderModules(docs: readonly DocType[]): string[] {
    const modules = docs.filter(({ kind }) => kind === "module");
    const brain = docs.find(({ kind }) => kind === "brain");
    const childrenOf = (parent: string): string[] => {
        const list =
            parent === ""
                ? listLinkedModules(brain, "modules")
                : listLinkedModules(
                      modules.find(({ modulePath }) => modulePath === parent),
                      "sub-modules",
                  );

        const place = (modulePath: string): number => {
            const index = list.indexOf(modulePath);

            return index === -1 ? list.length : index;
        };

        return modules
            .map(({ modulePath }) => modulePath)
            .filter(
                (modulePath) =>
                    modulePath.split("/").slice(0, -1).join("/") === parent,
            )
            .sort(
                (left, right) =>
                    place(left) - place(right) || compareCodeUnits(left, right),
            );
    };

    const walk = (parent: string): string[] =>
        childrenOf(parent).flatMap((child) => [child, ...walk(child)]);

    return walk("");
}

/** Lists the modules whose README a section of a page links, in order. */
export function listLinkedModules(
    doc: DocType | undefined,
    sectionId: string,
): string[] {
    const section =
        doc === undefined ? undefined : findSection(doc.maskedText, sectionId);
    if (doc === undefined || section === undefined) {
        return [];
    }

    const prefix = `${MODULES_PATH}/`;
    const targets = listLinkedFiles({
        maskedText: doc.maskedText.slice(section.start, section.end),
        docPath: doc.path,
        docsPath: doc.docsPath,
    });

    return targets
        .filter(
            (target) =>
                target.startsWith(prefix) && target.endsWith("/README.md"),
        )
        .map((target) => target.slice(prefix.length, -"/README.md".length));
}
