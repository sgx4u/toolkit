import { Node, SyntaxKind } from "ts-morph";
import type {
    CallExpression,
    ClassDeclaration,
    ClassExpression,
    Decorator,
    JsxOpeningElement,
    JsxSelfClosingElement,
    NewExpression,
    PropertyAccessExpression,
    SourceFile,
    TaggedTemplateExpression,
} from "ts-morph";
import { buildNodeId } from "../build-node-id/build-node-id.js";
import { isMappedDeclaration } from "../is-mapped-declaration/is-mapped-declaration.js";
import type { EdgeFactType } from "../extract-file-facts/extract-file-facts.type.js";
import {
    readWrappedArgument,
    unwrapComponent,
} from "../react/unwrap-component/unwrap-component.js";
import { toMappedFilePath } from "../to-mapped-file-path/to-mapped-file-path.js";

/** A JSX tag that names a component. */
type ComponentTagType = JsxOpeningElement | JsxSelfClosingElement;

/** A call written as one: `f()`, `new C()` or a tagged template. */
type CallType = CallExpression | NewExpression | TaggedTemplateExpression;

/** A class with a base class and no constructor of its own. */
type SubclassType = ClassDeclaration | ClassExpression;

/** A piece of code that uses a declaration. */
type UseType =
    | CallType
    | ComponentTagType
    | Decorator
    | PropertyAccessExpression
    | SubclassType;

/** What a call resolves to. */
type CallTargetType =
    | { kind: "node"; id: string }
    | { kind: "off-map" }
    | { kind: "local" }
    | { kind: "unresolved" };

/** What every resolution needs beside the node it resolves. */
type ResolveContextType = {
    root: string;

    /** The declaration that makes the call; `undefined` for a top-level call. */
    callerNode: Node | undefined;
    sourcePaths: ReadonlySet<string> | undefined;
};

/**
 * Reads a file's `calls` edges: each call whose target the type checker
 * resolves to a declaration on the map, from the declaration that makes the
 * call (the file, for a top-level call) to the one it calls. A component used
 * as a JSX tag is called by the declaration that renders it. A call of a
 * constant by its name goes to that constant, whatever gave it its type, and a
 * constant that is another function, renamed or wrapped as in `memo(raw)`,
 * calls that function. A tagged template
 * and a decorator written without parentheses are calls too, reading or writing
 * a property calls its getter or setter, and a class without a constructor
 * calls its base class's.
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
    const addCall = (from: string, target: CallTargetType): void => {
        if (target.kind === "node" && target.id !== from) {
            edges.push({
                from,
                to: target.id,
                rel: "calls",
                confidence: "static",
            });
        }
    };

    for (const use of sourceFile.getDescendants().filter(isUse)) {
        if (
            Node.isCallExpression(use) &&
            use.getExpression().getKind() === SyntaxKind.ImportKeyword
        ) {
            continue;
        }

        const caller = findCaller(use, callers);
        const target = resolveUseTarget({
            root,
            use,
            callerNode: caller?.node,
            sourcePaths,
        });
        if (target.kind === "unresolved") {
            // Only a call that is written counts, not a base class left implicit.
            unresolvedCalls += isSubclass(use) ? 0 : 1;
        }

        // The base constructor is run by the class, not by what holds it.
        const own = isSubclass(use) ? callers.get(use) : undefined;
        addCall(own ?? caller?.id ?? filePath, target);
    }

    for (const [node, from] of callers) {
        for (const declaration of listWrappedFunctions(node)) {
            addCall(
                from,
                resolveDeclarationTarget({
                    root,
                    declaration,
                    callerNode: node,
                    sourcePaths,
                }),
            );
        }
    }

    return { edges, unresolvedCalls };
}

/** Whether a node uses a declaration in a way that counts as a call. */
function isUse(node: Node): node is UseType {
    return (
        Node.isCallExpression(node) ||
        Node.isNewExpression(node) ||
        Node.isTaggedTemplateExpression(node) ||
        Node.isPropertyAccessExpression(node) ||
        // With parentheses, the call inside the decorator is the use.
        (Node.isDecorator(node) && !node.isDecoratorFactory()) ||
        isComponentTag(node) ||
        isSubclass(node)
    );
}

/** The closest declaration on the map around a call. */
function findCaller(
    call: Node,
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

/** Resolves any kind of use to the declaration it runs. */
function resolveUseTarget(
    options: ResolveContextType & { use: UseType },
): CallTargetType {
    const { use, ...rest } = options;
    if (
        Node.isCallExpression(use) ||
        Node.isNewExpression(use) ||
        Node.isTaggedTemplateExpression(use)
    ) {
        return resolveCallTarget({ ...rest, call: use });
    }
    if (Node.isPropertyAccessExpression(use)) {
        return resolveAccessorTarget({ ...rest, access: use });
    }
    if (Node.isDecorator(use)) {
        return resolveNameTarget({ ...rest, name: use.getExpression() });
    }
    if (isSubclass(use)) {
        return resolveConstructorTarget({
            ...rest,
            constructed: use.getExtends()?.getExpression(),
        });
    }

    return resolveNameTarget({ ...rest, name: use.getTagNameNode() });
}

/** Whether a node is a class that runs its base class's constructor. */
function isSubclass(node: Node): node is SubclassType {
    return (
        (Node.isClassDeclaration(node) || Node.isClassExpression(node)) &&
        node.getExtends() !== undefined &&
        node.getConstructors().length === 0
    );
}

/**
 * The functions of the project that a constant stands for: the one it is
 * another name of, or those passed to the call that makes it, as in
 * `memo(raw)` or `withAuth(cache(load))`. A constant that cannot be called,
 * such as `items.map(toId)`, stands for none.
 */
function listWrappedFunctions(node: Node): Node[] {
    if (!Node.isVariableDeclaration(node) || !isCallable(node)) {
        return [];
    }

    return listNamedValues(node.getInitializer())
        .map((name) => findValueDeclaration(name))
        .filter(
            (declaration): declaration is Node =>
                Node.isFunctionDeclaration(declaration) ||
                (Node.isVariableDeclaration(declaration) &&
                    isCallable(declaration)),
        );
}

/** Whether a value can be called; one of an unknown type may be. */
function isCallable(node: Node): boolean {
    const type = node.getType();

    return type.isAny() || type.getCallSignatures().length > 0;
}

/** The names an expression is made of: itself, or the arguments of its calls. */
function listNamedValues(expression: Node | undefined): Node[] {
    const value = skipTypeWrappers(expression);
    if (Node.isCallExpression(value)) {
        return value
            .getArguments()
            .flatMap((argument) => listNamedValues(argument));
    }

    return Node.isIdentifier(value) || Node.isPropertyAccessExpression(value)
        ? [value]
        : [];
}

/** An expression without brackets, `!`, `as` or `satisfies` around it. */
function skipTypeWrappers(expression: Node | undefined): Node | undefined {
    return Node.isParenthesizedExpression(expression) ||
        Node.isNonNullExpression(expression) ||
        Node.isAsExpression(expression) ||
        Node.isSatisfiesExpression(expression) ||
        Node.isTypeAssertion(expression)
        ? skipTypeWrappers(expression.getExpression())
        : expression;
}

/** Whether a node opens a JSX tag that is not an HTML or SVG element. */
function isComponentTag(node: Node): node is ComponentTagType {
    if (
        !Node.isJsxOpeningElement(node) &&
        !Node.isJsxSelfClosingElement(node)
    ) {
        return false;
    }

    const name = node.getTagNameNode();

    return (
        Node.isPropertyAccessExpression(name) ||
        (Node.isIdentifier(name) && !/^[a-z]|-/u.test(name.getText()))
    );
}

/** Resolves a call, `new` or tagged template to what it runs. */
function resolveCallTarget(
    options: ResolveContextType & { call: CallType },
): CallTargetType {
    const { root, call, callerNode, sourcePaths } = options;
    const isSuper =
        Node.isCallExpression(call) &&
        call.getExpression().getKind() === SyntaxKind.SuperKeyword;
    if (Node.isNewExpression(call) || isSuper) {
        return resolveConstructorTarget({
            root,
            constructed: Node.isNewExpression(call)
                ? call.getExpression()
                : findEnclosingClass(call)?.getExtends()?.getExpression(),
            callerNode,
            sourcePaths,
        });
    }

    const constant = findCalledConstant(call);
    if (constant !== undefined) {
        return resolveDeclarationTarget({
            root,
            declaration: constant,
            callerNode,
            sourcePaths,
        });
    }

    const signature = call
        .getProject()
        .getTypeChecker()
        .getResolvedSignature(call);
    // An `any` callee resolves to a signature with no declaration.
    if (signature?.compilerSignature.declaration === undefined) {
        return { kind: "unresolved" };
    }

    return resolveDeclarationTarget({
        root,
        declaration: toDeclarationNode(signature.getDeclaration()),
        callerNode,
        sourcePaths,
    });
}

/** The class whose constructor holds a `super()` call, a class expression included. */
function findEnclosingClass(
    call: CallExpression,
): ClassDeclaration | ClassExpression | undefined {
    return call.getFirstAncestor(
        (ancestor): ancestor is ClassDeclaration | ClassExpression =>
            Node.isClassDeclaration(ancestor) ||
            Node.isClassExpression(ancestor),
    );
}

/**
 * The constant a call names, as `typed()` or `handlers.typed()` through a
 * namespace import. The type checker's signature points at the constant's type,
 * or at a function written or wrapped inside it, so it cannot be used.
 */
function findCalledConstant(
    call: CallExpression | TaggedTemplateExpression,
): Node | undefined {
    const callee = skipTypeWrappers(
        Node.isTaggedTemplateExpression(call)
            ? call.getTag()
            : call.getExpression(),
    );
    if (
        !Node.isIdentifier(callee) &&
        !Node.isPropertyAccessExpression(callee)
    ) {
        return undefined;
    }

    const declaration = findValueDeclaration(callee);

    return Node.isVariableDeclaration(declaration) &&
        isMappedDeclaration(declaration)
        ? declaration
        : undefined;
}

/**
 * Resolves a property access to the getter or setter it runs. Any other
 * property, a method that is called included, is not a use here.
 */
function resolveAccessorTarget(
    options: ResolveContextType & { access: PropertyAccessExpression },
): CallTargetType {
    const { access, ...rest } = options;
    const declaration = access
        .getNameNode()
        .getSymbol()
        ?.getDeclarations()
        .find(
            (candidate) =>
                Node.isGetAccessorDeclaration(candidate) ||
                Node.isSetAccessorDeclaration(candidate),
        );

    // An accessor of an object literal has no node, and is no call to count.
    return declaration === undefined || !isMappedDeclaration(declaration)
        ? { kind: "off-map" }
        : resolveDeclarationTarget({ ...rest, declaration });
}

/** Resolves the name in `<Card />` or `@logged` to what it is declared as. */
function resolveNameTarget(
    options: ResolveContextType & { name: Node },
): CallTargetType {
    const { name, ...rest } = options;
    const declaration = findValueDeclaration(name);

    return declaration === undefined
        ? { kind: "unresolved" }
        : resolveDeclarationTarget({ ...rest, declaration });
}

/**
 * The declaration of the value a name stands for, followed through imports and
 * through `export default memo(Name)` or `forwardRef(Name)`.
 */
function findValueDeclaration(
    name: Node,
    seen: Set<Node> = new Set(),
): Node | undefined {
    const symbol = name.getSymbol();
    const declarations =
        (symbol?.getAliasedSymbol() ?? symbol)?.getDeclarations() ?? [];
    const declaration =
        declarations.find(
            (candidate) =>
                !Node.isInterfaceDeclaration(candidate) &&
                !Node.isTypeAliasDeclaration(candidate),
        ) ?? declarations[0];
    if (!Node.isExportAssignment(declaration) || seen.has(declaration)) {
        return declaration;
    }

    seen.add(declaration);
    const expression = declaration.getExpression();
    if (
        Node.isArrowFunction(expression) ||
        Node.isFunctionExpression(expression)
    ) {
        return declaration;
    }

    const wrapped = readWrappedArgument(expression);
    if (Node.isIdentifier(wrapped)) {
        return findValueDeclaration(wrapped, seen);
    }

    // A component written inside the wrapper is the default export's node. Any
    // other default export has none to point at.
    return unwrapComponent(expression) === undefined ? undefined : declaration;
}

/** Says where a declaration is: on the map, off it, or inside the caller. */
function resolveDeclarationTarget(
    options: ResolveContextType & { declaration: Node },
): CallTargetType {
    const { root, declaration, callerNode, sourcePaths } = options;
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

/** Resolves the class that `new`, `super()` or `extends` constructs. */
function resolveConstructorTarget(
    options: ResolveContextType & { constructed: Node | undefined },
): CallTargetType {
    const { root, constructed, callerNode, sourcePaths } = options;
    const declarations =
        constructed?.getType().getSymbol()?.getDeclarations() ?? [];
    const first = declarations[0];
    if (first === undefined) {
        return { kind: "unresolved" };
    }

    if (
        toMappedFilePath({
            root,
            sourceFile: first.getSourceFile(),
            sourcePaths,
        }) === undefined
    ) {
        return { kind: "off-map" };
    }

    const declaration = declarations.find((candidate) =>
        Node.isClassDeclaration(candidate),
    );
    if (declaration === undefined) {
        return { kind: "unresolved" };
    }

    if (isMappedDeclaration(declaration)) {
        const id = buildNodeId({
            root,
            node: declaration.getConstructors()[0] ?? declaration,
        });
        if (id !== undefined) {
            return { kind: "node", id };
        }
    } else if (
        callerNode !== undefined &&
        declaration.getAncestors().some((ancestor) => ancestor === callerNode)
    ) {
        return { kind: "local" };
    }

    return { kind: "unresolved" };
}

/**
 * A function or arrow assigned to a `const` or exported as default is mapped as
 * that `const` or export.
 */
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

/** Whether a declaration is a helper with a body, which a caller may declare inside itself. */
function isLocalHelper(declaration: Node): boolean {
    return (
        Node.isFunctionDeclaration(declaration) ||
        Node.isVariableDeclaration(declaration) ||
        Node.isArrowFunction(declaration) ||
        Node.isFunctionExpression(declaration) ||
        Node.isMethodDeclaration(declaration)
    );
}
