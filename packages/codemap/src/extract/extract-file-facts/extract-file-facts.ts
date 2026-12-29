import { Node } from "ts-morph";
import type {
    CallExpression,
    ClassDeclaration,
    ConstructorDeclaration,
    EnumDeclaration,
    ExportAssignment,
    FunctionDeclaration,
    GetAccessorDeclaration,
    InterfaceDeclaration,
    MethodDeclaration,
    SetAccessorDeclaration,
    SourceFile,
    Type,
    TypeAliasDeclaration,
    TypeNode,
    TypeParameterDeclaration,
    VariableDeclaration,
    VariableStatement,
} from "ts-morph";
import { buildNodeId } from "../build-node-id/build-node-id.js";
import { isMappedDeclaration } from "../is-mapped-declaration/is-mapped-declaration.js";
import { toMappedFilePath } from "../to-mapped-file-path/to-mapped-file-path.js";
import { extractCallEdges } from "../extract-call-edges/extract-call-edges.js";
import { extractImportEdges } from "../extract-import-edges/extract-import-edges.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { formatTypeText } from "../format-type-text/format-type-text.js";
import type { SourceFileEntryType } from "../list-source-files/list-source-files.type.js";
import { readMemberName } from "../read-member-name/read-member-name.js";
import { readSourceText } from "../read-source-text/read-source-text.js";
import { readParameters } from "../read-parameters/read-parameters.js";
import { detectNestKind } from "../nest/detect-nest-kind/detect-nest-kind.js";
import { readDependencies } from "../nest/read-dependencies/read-dependencies.js";
import { readModule } from "../nest/read-module/read-module.js";
import { formatWithoutFunctions } from "../format-without-functions/format-without-functions.js";
import {
    readControllerPrefix,
    readRoute,
} from "../nest/read-route/read-route.js";
import { readFileDirectives } from "../next/read-file-directives/read-file-directives.js";
import { readNextRoute } from "../next/read-next-route/read-next-route.js";
import type { NextRouteType } from "../next/read-next-route/read-next-route.type.js";
import { detectReactKind } from "../react/detect-react-kind/detect-react-kind.js";
import { readProps } from "../react/read-props/read-props.js";
import type { FunctionLikeType } from "../react/react.type.js";
import { unwrapComponent } from "../react/unwrap-component/unwrap-component.js";
import { readTypeText } from "../read-type-text/read-type-text.js";
import { sortEdges } from "../sort-edges/sort-edges.js";
import { hashBody } from "../hash-body/hash-body.js";
import { hashFacts } from "../hash-facts/hash-facts.js";
import { hashFile } from "../hash-file/hash-file.js";
import type {
    DeclarationDraftType,
    DeclarationNodeFactType,
    FileFactsType,
    FileNodeFactType,
    GenericFactType,
    NodeFactType,
} from "./extract-file-facts.type.js";

type SignatureNodeType =
    FunctionDeclaration | MethodDeclaration | ConstructorDeclaration;

/** The nodes a declaration's hashes are read from. */
type HashSourceType = {
    /** The declaration nodes, overload signatures and both accessors included. */
    owners: Node[];

    /** The bodies inside `owners`; `undefined` where there is none. */
    bodies: (Node | undefined)[];
};

type FileContextType = {
    root: string;

    /** Each declaration the file exports, with the names it is exported under. */
    exportedNodes: ReadonlyMap<Node, readonly string[]>;
    hashSources: Map<DeclarationDraftType, HashSourceType>;
    sourcePaths: ReadonlySet<string> | undefined;
    nestDtoIds: ReadonlySet<string> | undefined;

    /** Whether the file is `.tsx` or `.jsx`, so it can hold a React component. */
    isJsxFile: boolean;

    /** The App Router role of a page or layout file. */
    pageRoute: NextRouteType | undefined;

    /** The route a Next.js `route` file handles. */
    handledRoute: string | undefined;

    /** The component the file wraps in its default export, such as `memo(Card)`. */
    wrappedDefault: Node | undefined;
};

/** The HTTP methods a Next.js route handler can export. */
const NEXT_HTTP_METHODS = new Set([
    "GET",
    "HEAD",
    "OPTIONS",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
]);

/** A name that starts with a capital letter, as a component's does. */
const COMPONENT_NAME = /^[A-Z]/u;

/** Matches a file that can hold JSX. */
const JSX_FILE = /\.[jt]sx$/u;

/** Reads one source file's declarations as facts: a `file` node, then one node per declaration. */
export function extractFileFacts(options: {
    root: string;
    entry: SourceFileEntryType;
    sourcePaths?: ReadonlySet<string> | undefined;
    nestDtoIds?: ReadonlySet<string> | undefined;
}): FileFactsType {
    const { root, entry, sourcePaths, nestDtoIds } = options;
    const nextRoute = readNextRoute({
        filePath: entry.path,
        packagePath: entry.packagePath,
    });
    const isRouteFile = nextRoute?.kind === "next-route-handler";
    const pageRoute = isRouteFile ? undefined : nextRoute;
    const context: FileContextType = {
        root,
        exportedNodes: readExportedNodes(entry.sourceFile),
        hashSources: new Map(),
        sourcePaths,
        nestDtoIds,
        isJsxFile: JSX_FILE.test(entry.path),
        pageRoute,
        handledRoute: isRouteFile ? nextRoute.route : undefined,
        wrappedDefault: findWrappedDefault(entry.sourceFile),
    };

    const drafts = mergeSameIds(
        entry.sourceFile
            .getStatements()
            .flatMap((statement) => readStatement(statement, context)),
        context,
    );
    addPageExport(drafts, entry, context);
    addRouteHandlers(drafts, context);
    const nodes: NodeFactType[] = [
        readFileNode({ root, entry, sourcePaths }),
        ...drafts.map((draft) => addHashes(draft, context)),
    ];

    const callers = new Map<Node, string>();
    for (const [draft, { owners }] of context.hashSources) {
        for (const owner of owners) {
            callers.set(owner, draft.id);
        }
    }

    const edgeOptions = {
        root,
        sourceFile: entry.sourceFile,
        filePath: entry.path,
        sourcePaths,
    };
    const calls = extractCallEdges({ ...edgeOptions, callers });

    const facts: FileFactsType = {
        file: entry.path,
        fileHash: hashFile(entry.sourceFile),
        nodes,
        edges: sortEdges([...extractImportEdges(edgeOptions), ...calls.edges]),
    };

    if (calls.unresolvedCalls > 0) {
        facts.unresolvedCalls = calls.unresolvedCalls;
    }

    return facts;
}

/** Each declaration the file exports, with every name it is exported under. */
function readExportedNodes(sourceFile: SourceFile): Map<Node, string[]> {
    const exported = new Map<Node, string[]>();
    for (const [name, declarations] of sourceFile.getExportedDeclarations()) {
        for (const declaration of declarations) {
            exported.set(declaration, [
                ...(exported.get(declaration) ?? []),
                name,
            ]);
        }
    }

    return exported;
}

/**
 * The PascalCase function or component of this file that its default
 * export passes to a call, as `export default withAuth(Page)` does.
 */
function findWrappedDefault(sourceFile: SourceFile): Node | undefined {
    const assignment = sourceFile.getExportAssignment(
        (candidate) => !candidate.isExportEquals(),
    );

    return listCallArguments(assignment?.getExpression())
        .filter((argument) => Node.isIdentifier(argument))
        .flatMap((name) => name.getSymbol()?.getDeclarations() ?? [])
        .find(
            (declaration) =>
                declaration.getSourceFile() === sourceFile &&
                (Node.isFunctionDeclaration(declaration) ||
                    (Node.isVariableDeclaration(declaration) &&
                        unwrapComponent(declaration.getInitializer()) !==
                            undefined)) &&
                COMPONENT_NAME.test(declaration.getName() ?? ""),
        );
}

/** The arguments of a call, and of every call nested in it or called to make it. */
function listCallArguments(expression: Node | undefined): Node[] {
    if (!Node.isCallExpression(expression)) {
        return [];
    }

    return [
        ...expression
            .getArguments()
            .flatMap((argument) =>
                Node.isCallExpression(argument)
                    ? listCallArguments(argument)
                    : [argument],
            ),
        ...listCallArguments(expression.getExpression()),
    ];
}

/** Keeps one draft per id. */
function mergeSameIds(
    drafts: DeclarationDraftType[],
    context: FileContextType,
): DeclarationDraftType[] {
    const byId = new Map<string, DeclarationDraftType[]>();
    for (const draft of drafts) {
        byId.set(draft.id, [...(byId.get(draft.id) ?? []), draft]);
    }

    const kept = new Set<DeclarationDraftType>();
    for (const group of byId.values()) {
        const winner =
            group.find((draft) => !isTypeOnly(draft, context)) ??
            (group[0] as DeclarationDraftType);
        const { owners } = context.hashSources.get(winner) as HashSourceType;
        for (const other of group) {
            if (other !== winner) {
                owners.push(
                    ...(context.hashSources.get(other) as HashSourceType)
                        .owners,
                );
            }
        }

        kept.add(winner);
    }

    return drafts.filter((draft) => kept.has(draft));
}

/** Reads the declarations of one top-level statement. */
function readStatement(
    statement: Node,
    context: FileContextType,
): DeclarationDraftType[] {
    if (Node.isFunctionDeclaration(statement)) {
        return isReadSignature(statement)
            ? [readFunction(statement, context)]
            : [];
    }
    if (Node.isClassDeclaration(statement)) {
        return readClass(statement, context);
    }
    if (
        Node.isInterfaceDeclaration(statement) ||
        Node.isTypeAliasDeclaration(statement) ||
        Node.isEnumDeclaration(statement)
    ) {
        return readTypeDeclaration(statement, context);
    }
    if (Node.isVariableStatement(statement)) {
        return readConstants(statement, context);
    }
    if (Node.isExportAssignment(statement)) {
        return readDefaultExpression(statement, context);
    }

    return [];
}

/**
 * Adds the page of a `page` or `layout` file whose default export is declared
 * in another file, as `export { default } from "./home"` is.
 */
function addPageExport(
    drafts: DeclarationDraftType[],
    entry: SourceFileEntryType,
    context: FileContextType,
): void {
    const { pageRoute } = context;
    if (
        pageRoute === undefined ||
        drafts.some((draft) => draft.route !== undefined)
    ) {
        return;
    }

    const statement = entry.sourceFile
        .getStatements()
        .find((candidate) =>
            Node.isExportDeclaration(candidate)
                ? candidate
                      .getNamedExports()
                      .some(
                          (name) =>
                              (
                                  name.getAliasNode() ?? name.getNameNode()
                              ).getText() === "default",
                      )
                : Node.isExportAssignment(candidate) &&
                  !candidate.isExportEquals(),
        );
    if (statement === undefined) {
        return;
    }

    const draft: DeclarationDraftType = {
        id: `${entry.path}#default`,
        kind: pageRoute.kind,
        line: readLine(statement),
        exported: true,
        route: pageRoute.route,
    };
    context.hashSources.set(draft, { owners: [statement], bodies: [] });
    drafts.push(draft);
}

/** Gives each declaration a `route` file exports under an HTTP method its route. */
function addRouteHandlers(
    drafts: readonly DeclarationDraftType[],
    context: FileContextType,
): void {
    const { handledRoute } = context;
    if (handledRoute === undefined) {
        return;
    }

    for (const fact of drafts) {
        const { owners } = context.hashSources.get(fact) as HashSourceType;
        const names = owners.flatMap(
            (owner) => context.exportedNodes.get(owner) ?? [],
        );
        const [method, ...otherMethods] = [...new Set(names)].filter((name) =>
            NEXT_HTTP_METHODS.has(name),
        );
        if (method === undefined) {
            continue;
        }

        fact.kind = "next-route-handler";
        fact.http = { method, path: handledRoute };
        if (otherMethods.length > 0) {
            fact.http.otherMethods = otherMethods;
        }
    }
}

/** Reads the node of the file itself, with the declarations it re-exports. */
function readFileNode(options: {
    root: string;
    entry: SourceFileEntryType;
    sourcePaths: ReadonlySet<string> | undefined;
}): FileNodeFactType {
    const { root, entry, sourcePaths } = options;
    const reexports = new Set<string>();

    for (const declarations of entry.sourceFile
        .getExportedDeclarations()
        .values()) {
        for (const declaration of declarations) {
            if (
                declaration.getSourceFile() === entry.sourceFile ||
                !isMappedDeclaration(declaration) ||
                toMappedFilePath({
                    root,
                    sourceFile: declaration.getSourceFile(),
                    sourcePaths,
                }) === undefined
            ) {
                continue;
            }

            const id = buildNodeId({ root, node: declaration });
            if (id !== undefined) {
                reexports.add(id);
            }
        }
    }

    const fileNode: FileNodeFactType = {
        id: entry.path,
        kind: "file",
        line: 1,
        ...readFileDirectives(entry.sourceFile),
    };
    if (reexports.size > 0) {
        fileNode.reexports = [...reexports].sort(compareCodeUnits);
    }

    return fileNode;
}

/** Whether a draft is declared only by interfaces and type aliases, which have no value. */
function isTypeOnly(
    draft: DeclarationDraftType,
    context: FileContextType,
): boolean {
    const { owners } = context.hashSources.get(draft) as HashSourceType;

    return owners.every(
        (owner) =>
            Node.isInterfaceDeclaration(owner) ||
            Node.isTypeAliasDeclaration(owner),
    );
}

/**
 * Whether a function or method signature gets a node: the implementation, or
 * the first signature when there is no implementation (a `declare` function or
 * an abstract method).
 */
function isReadSignature(
    declaration: FunctionDeclaration | MethodDeclaration,
): boolean {
    if (!declaration.isOverload()) {
        return true;
    }

    return (
        declaration.getImplementation() === undefined &&
        readOverloads(declaration)[0] === declaration
    );
}

/** Reads a function declaration. */
function readFunction(
    declaration: FunctionDeclaration,
    context: FileContextType,
): DeclarationDraftType {
    const fact = createNode({
        node: declaration,
        kind: "function",
        exported: isExported(declaration, context),
        context,
        hashSource: {
            owners: [...readOverloads(declaration), declaration],
            bodies: [declaration.getBody()],
        },
    });
    addSignature(fact, declaration);
    addFrameworkKind({
        fact,
        node: declaration,
        fn: declaration,
        name: declaration.getName(),
        context,
    });

    return fact;
}

/** Reads a class, then its constructor, methods and accessors. */
function readClass(
    declaration: ClassDeclaration,
    context: FileContextType,
): DeclarationDraftType[] {
    const exported = isExported(declaration, context);
    const classFact = createNode({
        node: declaration,
        kind: "class",
        exported,
        context,
        // The members are the class's body; each member also has its own node.
        hashSource: {
            owners: [declaration],
            bodies: [declaration.getChildSyntaxList()],
        },
    });

    addGenerics(classFact, declaration.getTypeParameters());
    addDecorators(classFact, declaration);

    const nestKind = detectNestKind({
        declaration,
        id: classFact.id,
        nestDtoIds: context.nestDtoIds,
    });
    if (nestKind !== undefined) {
        classFact.kind = nestKind;
    }

    addNestClassFacts(classFact, declaration, context);

    const prefix =
        nestKind === "nest-controller"
            ? readControllerPrefix(declaration)
            : undefined;
    const members: DeclarationDraftType[] = [];

    // getConstructors() returns the implementation only, not overload signatures.
    for (const constructor of declaration.getConstructors()) {
        const fact = createNode({
            node: constructor,
            kind: "method",
            exported,
            context,
            hashSource: {
                owners: [...readOverloads(constructor), constructor],
                bodies: [constructor.getBody()],
            },
        });
        addSignature(fact, constructor);
        addMemberFlags(fact, constructor);
        members.push(fact);
    }

    const accessorFacts = new Map<string, DeclarationDraftType>();
    for (const member of declaration.getMembers()) {
        if (Node.isMethodDeclaration(member) && isReadSignature(member)) {
            const fact = createNode({
                node: member,
                kind: "method",
                exported,
                context,
                hashSource: {
                    owners: [...readOverloads(member), member],
                    bodies: [member.getBody()],
                },
            });

            addSignature(fact, member);
            addMemberFlags(fact, member);
            addDecorators(fact, member);

            const http =
                prefix === undefined
                    ? undefined
                    : readRoute({ method: member, prefix });
            if (http !== undefined) {
                fact.kind = "nest-route";
                fact.http = http;
            }

            members.push(fact);
        } else if (
            Node.isGetAccessorDeclaration(member) ||
            Node.isSetAccessorDeclaration(member)
        ) {
            readAccessor({ member, exported, context, accessorFacts, members });
        }
    }

    return [classFact, ...members];
}

/** Adds the generic parameters with their constraints and defaults. */
function addGenerics(
    fact: DeclarationDraftType,
    typeParameters: readonly TypeParameterDeclaration[],
): void {
    if (typeParameters.length === 0) {
        return;
    }

    fact.generics = typeParameters.map((typeParameter) => {
        const generic: GenericFactType = { name: typeParameter.getName() };
        const constraint = typeParameter.getConstraint();
        if (constraint !== undefined) {
            generic.constraint = formatTypeText(readSourceText(constraint));
        }

        const defaultType = typeParameter.getDefault();
        if (defaultType !== undefined) {
            generic.default = formatTypeText(readSourceText(defaultType));
        }

        return generic;
    });
}

/** Adds a declaration's decorators as written, when it has any. */
function addDecorators(
    fact: DeclarationDraftType,
    declaration: ClassDeclaration | MethodDeclaration,
): void {
    const decorators = declaration.getDecorators().map(formatWithoutFunctions);
    if (decorators.length > 0) {
        fact.decorators = decorators;
    }
}

/**
 * Adds the constructor dependencies of a Nest module, controller or provider,
 * and a module's lists.
 */
function addNestClassFacts(
    fact: DeclarationDraftType,
    declaration: ClassDeclaration,
    context: FileContextType,
): void {
    if (
        fact.kind !== "nest-module" &&
        fact.kind !== "nest-controller" &&
        fact.kind !== "nest-provider"
    ) {
        return;
    }

    const [constructor] = declaration.getConstructors();
    if (constructor !== undefined && constructor.getParameters().length > 0) {
        fact.dependencies = readDependencies({
            root: context.root,
            constructor,
            sourcePaths: context.sourcePaths,
        });
    }

    if (fact.kind === "nest-module") {
        fact.module = readModule({
            root: context.root,
            declaration,
            sourcePaths: context.sourcePaths,
        });
    }
}

/** Reads a getter or setter; the two of one name share a node. */
function readAccessor(options: {
    member: GetAccessorDeclaration | SetAccessorDeclaration;
    exported: boolean;
    context: FileContextType;
    accessorFacts: Map<string, DeclarationDraftType>;
    members: DeclarationDraftType[];
}): void {
    const { member, exported, context, accessorFacts, members } = options;
    const key = `${member.isStatic() ? "static " : ""}${readMemberName(member)}`;
    let fact = accessorFacts.get(key);
    if (fact === undefined) {
        fact = createNode({
            node: member,
            kind: "method",
            exported,
            context,
            hashSource: { owners: [], bodies: [] },
        });
        addMemberFlags(fact, member);
        accessorFacts.set(key, fact);
        members.push(fact);
    }

    const hashSource = context.hashSources.get(fact) as HashSourceType;
    hashSource.owners.push(member);
    hashSource.bodies.push(member.getBody());

    if (Node.isGetAccessorDeclaration(member)) {
        fact.accessor = fact.accessor === "set" ? "get-set" : "get";
        addReturnType(fact, member);
    } else {
        fact.accessor = fact.accessor === "get" ? "get-set" : "set";
        fact.params = readParameters(member.getParameters());
    }
}

/** Reads an interface, a type alias or an enum. */
function readTypeDeclaration(
    declaration: InterfaceDeclaration | TypeAliasDeclaration | EnumDeclaration,
    context: FileContextType,
): DeclarationDraftType[] {
    const fact = createNode({
        node: declaration,
        kind: "type",
        exported: isExported(declaration, context),
        context,
        // A type has no body: its whole declaration is its signature.
        hashSource: { owners: [declaration], bodies: [] },
    });
    if (!Node.isEnumDeclaration(declaration)) {
        addGenerics(fact, declaration.getTypeParameters());
    }

    return [fact];
}

/**
 * Reads the constants of a `const` statement, functions and components
 * included.
 */
function readConstants(
    statement: VariableStatement,
    context: FileContextType,
): DeclarationDraftType[] {
    if (statement.getDeclarationKind() !== "const") {
        return [];
    }

    const facts: DeclarationDraftType[] = [];
    for (const declaration of statement.getDeclarations()) {
        if (!Node.isIdentifier(declaration.getNameNode())) {
            facts.push(...readDestructuredHandlers(declaration, context));
            continue;
        }

        const initializer = declaration.getInitializer();
        const exported = isExported(declaration, context);
        if (
            Node.isArrowFunction(initializer) ||
            Node.isFunctionExpression(initializer)
        ) {
            const fact = createNode({
                node: declaration,
                kind: "function",
                exported,
                context,
                hashSource: {
                    owners: [declaration],
                    bodies: [initializer.getBody()],
                },
            });

            fact.params = readParameters(initializer.getParameters());
            addReturnType(fact, initializer);
            addGenerics(fact, initializer.getTypeParameters());
            addFrameworkKind({
                fact,
                node: declaration,
                fn: initializer,
                name: declaration.getName(),
                context,
            });

            facts.push(fact);
            continue;
        }

        const wrapped = unwrapComponent(initializer);
        if (
            wrapped !== undefined &&
            detectReactKind({
                name: declaration.getName(),
                fn: wrapped,
                isJsxFile: context.isJsxFile,
            }) === "react-component"
        ) {
            // memo() or forwardRef(): the component is the function inside.
            const fact = createNode({
                node: declaration,
                kind: "react-component",
                exported,
                context,
                hashSource: { owners: [declaration], bodies: [initializer] },
            });

            addReturnType(fact, wrapped);
            addGenerics(fact, wrapped.getTypeParameters());
            addFrameworkKind({
                fact,
                node: declaration,
                fn: wrapped,
                name: declaration.getName(),
                context,
            });

            facts.push(fact);
            continue;
        }

        const fact = createNode({
            node: declaration,
            kind: "const",
            exported,
            context,
            hashSource: { owners: [declaration], bodies: [initializer] },
        });

        const type = declaration.getType();
        const typeNode = declaration.getTypeNode();
        // An inferred literal type is widened; a written one is kept.
        const isWidened = typeNode === undefined;
        const { text, unresolved } = readTypeText({
            type:
                isWidened && type.isLiteral()
                    ? type.getBaseTypeOfLiteralType()
                    : type,
            enclosingNode: declaration,
            typeNode,
            widenLiterals: isWidened,
        });
        fact.type = text;
        if (unresolved) {
            fact.typeUnresolved = true;
        }

        addPageRoute(fact, declaration, context);
        facts.push(fact);
    }

    return facts;
}

/**
 * The names that `const { GET, POST } = …` in a `route` file exports as HTTP
 * methods, one node each. Other destructured names get no node.
 */
function readDestructuredHandlers(
    declaration: VariableDeclaration,
    context: FileContextType,
): DeclarationDraftType[] {
    const pattern = declaration.getNameNode();
    if (
        context.handledRoute === undefined ||
        !Node.isObjectBindingPattern(pattern)
    ) {
        return [];
    }

    return pattern
        .getElements()
        .filter((element) =>
            context.exportedNodes
                .get(element)
                ?.some((name) => NEXT_HTTP_METHODS.has(name)),
        )
        .map((element) => {
            const fact = createNode({
                node: element,
                kind: "const",
                exported: true,
                context,
                hashSource: {
                    owners: [element],
                    bodies: [declaration.getInitializer()],
                },
            });
            const { text, unresolved } = readTypeText({
                type: element.getType(),
                enclosingNode: element,
                typeNode: undefined,
                widenLiterals: declaration.getTypeNode() === undefined,
            });
            fact.type = text;
            if (unresolved) {
                fact.typeUnresolved = true;
            }

            return fact;
        });
}

/** Reads a function or call written after `export default`. */
function readDefaultExpression(
    statement: ExportAssignment,
    context: FileContextType,
): DeclarationDraftType[] {
    if (statement.isExportEquals()) {
        return [];
    }

    const expression = statement.getExpression();
    if (Node.isCallExpression(expression)) {
        return readDefaultCall(statement, expression, context);
    }
    if (
        !Node.isArrowFunction(expression) &&
        !Node.isFunctionExpression(expression)
    ) {
        return [];
    }

    const fact = createNode({
        node: statement,
        kind: "function",
        exported: true,
        context,
        hashSource: { owners: [statement], bodies: [expression.getBody()] },
    });

    fact.params = readParameters(expression.getParameters());
    addReturnType(fact, expression);
    addGenerics(fact, expression.getTypeParameters());
    addFrameworkKind({
        fact,
        node: statement,
        fn: expression,
        name: undefined,
        context,
    });

    return [fact];
}

/**
 * The node of `export default <call>`: a component written inside `memo` or
 * `forwardRef`, or the page of a `page` or `layout` file that wraps no
 * component declared in that file.
 */
function readDefaultCall(
    statement: ExportAssignment,
    expression: CallExpression,
    context: FileContextType,
): DeclarationDraftType[] {
    const isPage = context.pageRoute !== undefined;
    const inline = listCallArguments(expression).find(
        (argument) =>
            Node.isArrowFunction(argument) ||
            Node.isFunctionExpression(argument),
    ) as FunctionLikeType | undefined;
    const isComponentWrapper =
        inline !== undefined && unwrapComponent(expression) === inline;
    if (isPage ? context.wrappedDefault !== undefined : !isComponentWrapper) {
        return [];
    }

    const fact = createNode({
        node: statement,
        kind: "function",
        exported: true,
        context,
        hashSource: { owners: [statement], bodies: [expression] },
    });
    if (inline === undefined) {
        addPageRoute(fact, statement, context);
        return [fact];
    }

    addReturnType(fact, inline);
    addGenerics(fact, inline.getTypeParameters());
    addFrameworkKind({
        fact,
        node: statement,
        fn: inline,
        name: "Default",
        context,
    });

    return [fact];
}

/**
 * Creates a node with its id and place, and keeps what its hashes are read
 * from.
 */
function createNode(options: {
    node: Node;
    kind: DeclarationDraftType["kind"];
    exported: boolean;
    context: FileContextType;
    hashSource: HashSourceType;
}): DeclarationDraftType {
    const { node, kind, exported, context, hashSource } = options;
    const id = buildNodeId({ root: context.root, node });
    if (id === undefined) {
        throw new Error(
            `No node id for a ${kind} at line ${node.getStartLineNumber()} of ${node.getSourceFile().getFilePath()}.`,
        );
    }

    const draft: DeclarationDraftType = {
        id,
        kind,
        line: readLine(node),
        exported,
    };

    const declaredName = id.endsWith("#default")
        ? readDeclaredName(node)
        : undefined;
    if (declaredName !== undefined) {
        draft.declaredName = declaredName;
    }

    context.hashSources.set(draft, hashSource);

    return draft;
}

/** Whether the file exports a declaration under any name. */
function isExported(node: Node, context: FileContextType): boolean {
    return context.exportedNodes.has(node);
}

/** Adds the parameters, return type and generics of the first signature. */
function addSignature(
    fact: DeclarationDraftType,
    declaration: SignatureNodeType,
): void {
    const overloads = readOverloads(declaration);
    const signature = overloads[0] ?? declaration;
    fact.params = readParameters(signature.getParameters());
    if (!Node.isConstructorDeclaration(signature)) {
        addReturnType(fact, signature);
    }

    addGenerics(fact, signature.getTypeParameters());

    // Without an implementation, the overloads include this signature itself.
    const minimumCount = declaration.isOverload() ? 2 : 1;
    if (overloads.length >= minimumCount) {
        fact.overloads = overloads.length;
    }
}

/** Gives a function its React or Next.js kind. */
function addFrameworkKind(options: {
    fact: DeclarationDraftType;
    node: Node;
    fn: FunctionLikeType;
    name: string | undefined;
    context: FileContextType;
}): void {
    const { fact, node, fn, name, context } = options;
    const reactKind = detectReactKind({
        name,
        fn,
        isJsxFile: context.isJsxFile,
    });
    if (reactKind !== undefined) {
        fact.kind = reactKind;
    }
    if (reactKind === "react-component" && node === context.wrappedDefault) {
        // What the file exports is this component, wrapped.
        fact.exported = true;
    }

    addPageRoute(fact, node, context);

    if (
        fact.kind === "react-component" ||
        fact.kind === "next-page" ||
        fact.kind === "next-layout"
    ) {
        delete fact.params;
        const props = readProps(fn);
        if (props !== undefined) {
            fact.props = props;
        }
    }
}

/** Gives the default export of a `page` or `layout` file, wrapped or not, its route. */
function addPageRoute(
    fact: DeclarationDraftType,
    node: Node,
    context: FileContextType,
): void {
    const { pageRoute, wrappedDefault } = context;
    if (
        pageRoute !== undefined &&
        (node === wrappedDefault || fact.id.endsWith("#default"))
    ) {
        fact.kind = pageRoute.kind;
        // Wrapped or not, it is what the file exports as default.
        fact.exported = true;
        fact.route = pageRoute.route;
    }
}

/** The name a declaration is written with, as `function Button` is. */
function readDeclaredName(node: Node): string | undefined {
    const nameNode = Node.hasName(node) ? node.getNameNode() : undefined;

    return Node.isIdentifier(nameNode) ? nameNode.getText() : undefined;
}

/** Adds the two hashes of a finished node. */
function addHashes(
    draft: DeclarationDraftType,
    context: FileContextType,
): DeclarationNodeFactType {
    const { owners, bodies } = context.hashSources.get(draft) as HashSourceType;

    return {
        ...draft,
        factsHash: hashFacts({ fact: draft, owners, bodies }),
        bodyHash: hashBody(bodies),
    };
}

/** The line of a declaration's name, or of the declaration when it has none. */
function readLine(node: Node): number {
    const nameNode = Node.hasName(node) ? node.getNameNode() : undefined;

    return (nameNode ?? node).getStartLineNumber();
}

/**
 * The overload signatures of a function, method or constructor, and the
 * signature itself when it has no implementation. ts-morph finds them by
 * scanning every sibling, which makes a file of thousands of functions
 * quadratic, so it is asked only when the name is declared more than once.
 */
function readOverloads<Declaration extends SignatureNodeType>(
    declaration: Declaration,
): Declaration[] {
    const declarationCount =
        declaration.getSymbol()?.getDeclarations().length ?? 2;
    if (declarationCount > 1) {
        return declaration.getOverloads() as Declaration[];
    }

    return declaration.isOverload() ? [declaration] : [];
}

/** Adds the return type, a type predicate as it is written. */
function addReturnType(
    fact: DeclarationDraftType,
    signature: Node & {
        getReturnType: () => Type;
        getReturnTypeNode: () => TypeNode | undefined;
    },
): void {
    const returnTypeNode = signature.getReturnTypeNode();
    // The checker gives a predicate as `boolean` or `void`, so the written
    // one is kept, with the type after `is` read like any other.
    const predicate = Node.isTypePredicate(returnTypeNode)
        ? returnTypeNode
        : undefined;
    const typeNode =
        predicate === undefined ? returnTypeNode : predicate.getTypeNode();
    // `asserts value` names no type.
    if (predicate !== undefined && typeNode === undefined) {
        fact.returns = formatTypeText(readSourceText(predicate));
        return;
    }

    const { text, unresolved } = readTypeText({
        type:
            predicate === undefined
                ? signature.getReturnType()
                : (typeNode as TypeNode).getType(),
        enclosingNode: signature,
        typeNode,
    });
    fact.returns =
        predicate === undefined
            ? text
            : `${predicate.hasAssertsModifier() ? "asserts " : ""}${predicate.getParameterNameNode().getText()} is ${text}`;
    if (unresolved) {
        fact.returnsUnresolved = true;
    }
}

/** Marks a class member that is static, private or protected. */
function addMemberFlags(
    fact: DeclarationDraftType,
    member:
        | MethodDeclaration
        | ConstructorDeclaration
        | GetAccessorDeclaration
        | SetAccessorDeclaration,
): void {
    if (!Node.isConstructorDeclaration(member) && member.isStatic()) {
        fact.static = true;
    }

    const scope = member.getScope();
    if (scope === "private" || scope === "protected") {
        fact.visibility = scope;
    }
}
