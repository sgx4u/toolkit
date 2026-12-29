import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import { listLinkedModules } from "../order-modules/order-modules.js";
import type { DocType } from "../read-docs/read-docs.type.js";

/**
 * Checks the lists that set the order of the modules: every top-level module is
 * in the **Modules** list of `brain/README.md`, every sub-module is in the
 * **Sub-modules** list of its parent, and every listed module exists.
 */
export function checkModuleLists(docs: readonly DocType[]): DocsFindingType[] {
    const modulePaths = docs
        .filter(({ kind }) => kind === "module")
        .map(({ modulePath }) => modulePath);

    return docs.flatMap((doc) => {
        if (doc.kind !== "brain" && doc.kind !== "module") {
            return [];
        }

        const [sectionId, listName] =
            doc.kind === "brain"
                ? (["modules", "Modules"] as const)
                : (["sub-modules", "Sub-modules"] as const);
        const listed = listLinkedModules(doc, sectionId);
        const children = modulePaths.filter(
            (modulePath) =>
                modulePath.split("/").slice(0, -1).join("/") === doc.modulePath,
        );

        return [
            ...children
                .filter((child) => !listed.includes(child))
                .map(
                    (child) =>
                        `the ${listName} list does not link the module ${child}`,
                ),
            ...listed
                .filter((linked) => !modulePaths.includes(linked))
                .map(
                    (linked) =>
                        `the ${listName} list links the module ${linked}, which has no README.md`,
                ),
        ].map((message) => ({ path: doc.path, message }));
    });
}
