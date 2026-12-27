import {
    FOLDER_NODE_ID_PREFIX,
    PROJECT_NODE_ID,
} from "../../constants/notes.constants.js";
import type { ResolvedPackageType } from "../../config/load-config/load-config.type.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { findPackage } from "../../utils/find-package.util.js";
import type { GraphRouteType } from "../derive-routes/derive-routes.type.js";
import type { GraphTreeType } from "./build-tree.type.js";

/** Places every file and declaration of the facts in one tree. */
export function buildTree(options: {
    facts: readonly FileFactsType[];
    packages: ReadonlyArray<Pick<ResolvedPackageType, "id" | "path">>;
    routes: ReadonlyArray<Pick<GraphRouteType, "id" | "file">>;
}): GraphTreeType {
    const { facts, packages, routes } = options;
    const parents = new Map<string, string>();
    const packageIds = new Set<string>();

    for (const { file, nodes } of facts) {
        const owner = findPackage(file, packages);
        let parent = PROJECT_NODE_ID;
        if (packages.length > 1 && owner !== undefined) {
            parent = owner.id;
            parents.set(parent, PROJECT_NODE_ID);
            packageIds.add(parent);
        }

        const ownerPath =
            owner === undefined || owner.path === "." ? "" : `${owner.path}/`;
        const folders = file.slice(ownerPath.length).split("/").slice(0, -1);
        let folderPath = ownerPath;
        for (const folder of folders) {
            const id = `${FOLDER_NODE_ID_PREFIX}${folderPath}${folder}`;
            parents.set(id, parent);
            parent = id;
            folderPath += `${folder}/`;
        }

        parents.set(file, parent);
        for (const node of nodes) {
            if (node.kind !== "file") {
                parents.set(node.id, file);
            }
        }
    }

    for (const { id, file } of routes) {
        parents.set(id, file);
    }

    return { parents, children: listChildren(parents), packageIds };
}

/** The sorted children of each parent. */
function listChildren(
    parents: ReadonlyMap<string, string>,
): Map<string, string[]> {
    const children = new Map<string, string[]>();

    for (const [id, parent] of parents) {
        const siblings = children.get(parent);
        if (siblings === undefined) {
            children.set(parent, [id]);
        } else {
            siblings.push(id);
        }
    }

    for (const siblings of children.values()) {
        siblings.sort(compareCodeUnits);
    }

    return children;
}
