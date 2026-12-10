import { Node, SyntaxKind } from "ts-morph";
import type { CallExpression, SourceFile } from "ts-morph";
import { buildNodeId } from "../build-node-id/build-node-id.js";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";
import { toMappedFilePath } from "../to-mapped-file-path/to-mapped-file-path.js";

/** What a call resolves to. */
type CallTargetType =
    | { kind: "node"; id: string }
    | { kind: "off-map" }
    | { kind: "local" }
    | { kind: "unresolved" };

/**
 * Reads a file's `calls` edges: each call whose target the type checker
 * resolves to a declaration on the map, from the declaration that makes
 * the call (the file, for a top-level call) to the one it calls.
 *
 * The checker resolves through types, so `this.bookmarks.create()` reaches
 * the service method of the injected property's class, and a call through
 * a barrel reaches the declaration where it is defined. A call into a
 * package, TypeScript's lib or a file off the map gives no edge and is not
 * counted. A call the checker cannot tie to a mapped declaration (an `any`
 * value, a missing package, an interface method, a function passed as a
 * parameter) is never guessed: it is counted in `unresolvedCalls`. A call
 * to a helper with a body declared inside the caller, and a call to
 * itself, are skipped. Every edge has `confidence: "static"`.
 *
 * @param options - The absolute root, the file and its repository path, the declaration nodes of the file mapped to their ids, and optionally every listed source path.
 * @returns The edges in source order, and the number of unresolved calls.
 */
export function extractCallEdges(options: {
    root: string;
    sourceFile: SourceFile;
    filePath: string;
    callers: ReadonlyMap<Node, string>;
    sourcePaths?: ReadonlySet<string> | undefined;
}): { edges: EdgeFactType[]; unresolvedCalls: number } {
    const { root, sourceFile, filePath, callers, sourcePaths } = options;
    const edges: EdgeFactType[] = [];
    let unresolvedCalls = 0;
    for (const call of sourceFile.getDescendantsOfKind(
        SyntaxKind.CallExpression,
    )) {
        if (call.getExpression().getKind() === SyntaxKind.ImportKeyword) {
            continue;
        }
        const caller = findCaller(call, callers);
        const target = resolveCallTarget({
            root,
            call,
            callerNode: caller?.node,
            sourcePaths,
        });
        if (target.kind === "unresolved") {
            unresolvedCalls += 1;
        } else if (target.kind === "node") {
            const from = caller?.id ?? filePath;
            if (target.id !== from) {
                edges.push({
                    from,
                    to: target.id,
                    rel: "calls",
                    confidence: "static",
                });
            }
        }
    }
    return { edges, unresolvedCalls };
}

function findCaller(
    call: CallExpression,
    callers: ReadonlyMap<Node, string>,
): { node: Node; id: string } | undefined {
    for (const ancestor of call.getAncestors()) {
        const id = callers.get(ancestor);
        if (id !== undefined) {
            return { node: ancestor, id };
        }
    }
    return undefined;
}

function resolveCallTarget(options: {
    root: string;
    call: CallExpression;
    callerNode: Node | undefined;
    sourcePaths: ReadonlySet<string> | undefined;
}): CallTargetType {
    const { root, call, callerNode, sourcePaths } = options;
    const signature = call
        .getProject()
        .getTypeChecker()
        .getResolvedSignature(call);
    // An `any` callee resolves to a signature with no declaration.
    if (signature?.compilerSignature.declaration === undefined) {
        return { kind: "unresolved" };
    }
    const declaration = toDeclarationNode(signature.getDeclaration());
    if (
        toMappedFilePath({
            root,
            sourceFile: declaration.getSourceFile(),
            sourcePaths,
        }) === undefined
    ) {
        return { kind: "off-map" };
    }
    if (isMappedDeclaration(declaration)) {
        const id = buildNodeId({ root, node: declaration });
        if (id !== undefined) {
            return { kind: "node", id };
        }
    }
    if (
        callerNode !== undefined &&
        isLocalHelper(declaration) &&
        declaration.getAncestors().some((ancestor) => ancestor === callerNode)
    ) {
        return { kind: "local" };
    }
    return { kind: "unresolved" };
}

/** A function or arrow assigned to a `const` or exported as default is mapped as that `const` or export. */
function toDeclarationNode(declaration: Node): Node {
    if (
        Node.isArrowFunction(declaration) ||
        Node.isFunctionExpression(declaration)
    ) {
        const parent = declaration.getParent();
        if (
            Node.isVariableDeclaration(parent) ||
            Node.isExportAssignment(parent)
        ) {
            return parent;
        }
    }
    return declaration;
}

/**
 * Whether a declaration is a helper with a body, which a caller may declare
 * inside itself. A function type, such as a callback parameter's, is not:
 * calling one is a dynamic call.
 */
function isLocalHelper(declaration: Node): boolean {
    return (
        Node.isFunctionDeclaration(declaration) ||
        Node.isVariableDeclaration(declaration) ||
        Node.isArrowFunction(declaration) ||
        Node.isFunctionExpression(declaration) ||
        Node.isMethodDeclaration(declaration)
    );
}

/** Whether `extractFileFacts` gives this declaration a node. */
function isMappedDeclaration(declaration: Node): boolean {
    if (
        Node.isFunctionDeclaration(declaration) ||
        Node.isClassDeclaration(declaration) ||
        Node.isExportAssignment(declaration)
    ) {
        return Node.isSourceFile(declaration.getParent());
    }
    if (Node.isVariableDeclaration(declaration)) {
        const statement = declaration.getVariableStatement();
        return (
            statement !== undefined &&
            Node.isSourceFile(statement.getParent()) &&
            statement.getDeclarationKind() === "const" &&
            Node.isIdentifier(declaration.getNameNode())
        );
    }
    if (
        Node.isMethodDeclaration(declaration) ||
        Node.isConstructorDeclaration(declaration) ||
        Node.isGetAccessorDeclaration(declaration) ||
        Node.isSetAccessorDeclaration(declaration)
    ) {
        const owner = declaration.getParent();
        return (
            Node.isClassDeclaration(owner) &&
            Node.isSourceFile(owner.getParent())
        );
    }
    return false;
}
