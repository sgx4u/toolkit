import {
    FOLDER_NODE_ID_PREFIX,
    PROJECT_NODE_ID,
} from "../../constants/notes.constants.js";
import type {
    DeclarationNodeFactType,
    FileFactsType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { indexNotes } from "../../notes/index-notes/index-notes.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { findPackage } from "../../utils/find-package.util.js";
import { toOneLine } from "../../utils/to-one-line.util.js";
import { formatSignature } from "../format-signature/format-signature.js";
import type {
    OutlineEntryType,
    OutlineNodeType,
    OutlineSourceType,
    OutlineTreeType,
    OutlineViewType,
} from "./build-outline.type.js";

/**
 * The tree of the project: its packages, their folders and files, and each
 * file's declarations with the members of a class under the class. A package
 * without a mapped file is left out.
 */
export function buildOutlineTree(source: OutlineSourceType): OutlineTreeType {
    const tree: OutlineTreeType = {
        project: createNode(PROJECT_NODE_ID, "project", ""),
        packages: new Map(),
        folders: new Map(),
        files: new Map(),
    };

    for (const facts of source.facts) {
        addFile(tree, facts, source.packages);
    }

    tree.project.children = [...tree.packages.values()];
    for (const node of [
        tree.project,
        ...tree.packages.values(),
        ...tree.folders.values(),
    ]) {
        node.children.sort((left, right) =>
            compareCodeUnits(left.path, right.path),
        );
    }

    return tree;
}

/**
 * The node of a folder, with the packages that lie under it, or `undefined`
 * when no mapped file is in the folder.
 */
export function findFolder(
    tree: OutlineTreeType,
    path: string,
): OutlineNodeType | undefined {
    const own = tree.folders.get(path);
    const nested = tree.project.children.filter((child) =>
        child.path.startsWith(`${path}/`),
    );
    if (nested.length === 0) {
        return own;
    }

    return {
        ...createNode(`${FOLDER_NODE_ID_PREFIX}${path}`, "folder", path),
        children: [...(own?.children ?? []), ...nested].sort((left, right) =>
            compareCodeUnits(left.path, right.path),
        ),
    };
}

/**
 * A node with what its view shows: its note, and what is in it down to the
 * depth. Without a depth, the project shows its packages and folders, a
 * package or a folder shows one level, and a file shows everything.
 */
export function describeOutline(
    target: OutlineNodeType,
    view: OutlineViewType,
): OutlineEntryType {
    const notes = indexNotes(view.notes);
    const attention = new Map<string, string[]>();
    for (const { id, reason } of [
        ...view.report.missing,
        ...view.report.stale,
    ]) {
        attention.set(id, [...(attention.get(id) ?? []), reason]);
    }

    const isShown = (child: OutlineNodeType, level: number): boolean => {
        if (view.depth !== undefined) {
            return level <= view.depth;
        }
        if (target.kind === "project") {
            return child.kind === "package" || child.kind === "folder";
        }

        return target.kind === "file" || level === 1;
    };

    const describe = (
        node: OutlineNodeType,
        level: number,
    ): OutlineEntryType => {
        const listed =
            node.kind === "file" && !view.isNamedFile
                ? node.children.filter(
                      (child) => child.declaration?.node.exported,
                  )
                : node.children;
        const shown = listed.filter((child) => isShown(child, level + 1));
        const { declaration } = node;

        return {
            id: node.id,
            kind: node.kind,
            ...(declaration === undefined
                ? {}
                : {
                      line: declaration.node.line,
                      exported: declaration.node.exported,
                      signature: formatSignature({
                          ...declaration,
                          isShort: view.isShort,
                      }),
                  }),
            summary: toOneLine(notes.get(node.id)?.summary ?? ""),
            attention: attention.get(node.id) ?? [],
            entries: shown.map((child) => describe(child, level + 1)),
            hidden: listed.length - shown.length,
            notExported: node.children.length - listed.length,
        };
    };

    return describe(target, 0);
}

/** Adds a file under its package and folders, with its declarations. */
function addFile(
    tree: OutlineTreeType,
    facts: FileFactsType,
    packages: OutlineSourceType["packages"],
): void {
    const owner = findPackage(facts.file, packages);
    if (owner === undefined) {
        return;
    }

    let parent = tree.packages.get(owner.id);
    if (parent === undefined) {
        parent = createNode(owner.id, "package", owner.path);
        tree.packages.set(owner.id, parent);
    }

    const segments = facts.file.split("/");
    const depth = owner.path === "." ? 0 : owner.path.split("/").length;
    for (let end = depth + 1; end < segments.length; end += 1) {
        const path = segments.slice(0, end).join("/");
        let folder = tree.folders.get(path);
        if (folder === undefined) {
            folder = createNode(
                `${FOLDER_NODE_ID_PREFIX}${path}`,
                "folder",
                path,
            );
            tree.folders.set(path, folder);
            parent.children.push(folder);
        }

        parent = folder;
    }

    const file = createNode(facts.file, "file", facts.file);
    file.children = nestDeclarations(facts);
    tree.files.set(facts.file, file);
    parent.children.push(file);
}

/** A file's declarations by line, each class member under its class. */
function nestDeclarations(facts: FileFactsType): OutlineNodeType[] {
    const declarations = facts.nodes
        .filter((node): node is DeclarationNodeFactType => node.kind !== "file")
        .sort((left, right) => left.line - right.line);
    const nodes = new Map<string, OutlineNodeType>(
        declarations.map(({ id, kind }) => [id, createNode(id, kind, "")]),
    );
    const top: OutlineNodeType[] = [];

    for (const declaration of declarations) {
        const { id } = declaration;
        const node = nodes.get(id) as OutlineNodeType;
        const parentId = findParentId(id, facts.file, nodes);
        let name =
            parentId === undefined
                ? id.slice(facts.file.length + 1)
                : id.slice(parentId.length + 1);
        if (name === "default") {
            name = declaration.declaredName ?? name;
        }
        // A static member that shares its name with another has this segment.
        if (declaration.static === true && name.startsWith("static.")) {
            name = name.slice("static.".length);
        }

        node.declaration = { node: declaration, name };
        const siblings =
            parentId === undefined
                ? top
                : (nodes.get(parentId) as OutlineNodeType).children;
        siblings.push(node);
    }

    return top;
}

/** The id of the declaration a member belongs to, or `undefined`. */
function findParentId(
    id: string,
    file: string,
    nodes: ReadonlyMap<string, OutlineNodeType>,
): string | undefined {
    for (
        let dot = id.lastIndexOf(".");
        dot > file.length;
        dot = id.lastIndexOf(".", dot - 1)
    ) {
        const candidate = id.slice(0, dot);
        if (nodes.has(candidate)) {
            return candidate;
        }
    }

    return undefined;
}

/** A node of the tree without children. */
function createNode(
    id: string,
    kind: OutlineNodeType["kind"],
    path: string,
): OutlineNodeType {
    return { id, kind, path, children: [] };
}
