import { Node } from "ts-morph";
import type {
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
    VariableStatement,
} from "ts-morph";
import { buildNodeId } from "../build-node-id/build-node-id.js";
import { extractCallEdges } from "../extract-call-edges/extract-call-edges.js";
import { extractImportEdges } from "../extract-import-edges/extract-import-edges.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { formatTypeText } from "../format-type-text/format-type-text.js";
import type { SourceFileEntryType } from "../list-source-files/list-source-files.js";
import { readParameters } from "../read-parameters/read-parameters.js";
import { detectNestKind } from "../nest/detect-nest-kind/detect-nest-kind.js";
import { readDependencies } from "../nest/read-dependencies/read-dependencies.js";
import { readModule } from "../nest/read-module/read-module.js";
import { formatDecorator } from "../nest/read-nest-decorator/read-nest-decorator.js";
import {
    readControllerPrefix,
    readRoute,
} from "../nest/read-route/read-route.js";
import { readFileDirectives } from "../next/read-file-directives/read-file-directives.js";
import { readNextRoute } from "../next/read-next-route/read-next-route.js";
import type { NextRouteType } from "../next/read-next-route/read-next-route.js";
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
    exportedNodes: ReadonlySet<Node>;
    hashSources: Map<DeclarationDraftType, HashSourceType>;
    sourcePaths: ReadonlySet<string> | undefined;
    nestDtoIds: ReadonlySet<string> | undefined;
    /** Whether the file is `.tsx` or `.jsx`, so it can hold a React component. */
    isJsxFile: boolean;
    /** The App Router role of the file, when it is a page, layout or route handler. */
    nextRoute: NextRouteType | undefined;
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

/** Matches a file that can hold JSX. */
const JSX_FILE = /\.[jt]sx$/u;

/**
 * Reads one source file's declarations as facts: a `file` node, then one node per declaration.
 *
 * Covers functions (including arrow functions and function expressions
 * assigned to a `const`), classes with their methods, accessors and
 * constructor, interfaces, type aliases, enums and other constants. Each
 * node has its id, kind, line and exported flag; functions and methods add
 * parameters, return type, generics and an overload count. The `file` node
 * lists the declarations it re-exports from other files by their own ids.
 * Each declaration carries a `factsHash` and a `bodyHash`, and the file a
 * `fileHash`; comments, whitespace and line endings change none of them.
 * The `edges` are the file's imports and re-exports of other mapped files
 * and the calls its declarations make to mapped declarations, sorted and
 * de-duplicated; calls the type checker cannot resolve are counted in
 * `unresolvedCalls`. Pass `sourcePaths` (every listed source path) so
 * edges to files the config excludes are left out.
 * NestJS declarations get their Nest kind (see `detectNestKind`), routes
 * their `http` method and path, Nest classes their constructor
 * `dependencies`, and modules their `module` lists. Pass `nestDtoIds`
 * from `findNestDtoIds` so DTO classes get the `nest-dto` kind.
 * React components and hooks get their kind, components their `props`;
 * App Router pages, layouts and route handlers their kind and route, read
 * from the entry's `packagePath`; and the file node `client` or `server`
 * when the file begins with that directive.
 * Nothing is written to disk, and no value holds source code.
 *
 * @param options - The absolute repository root, the file from `listSourceFiles`, and optionally every listed source path.
 * @returns The file's facts, nodes in source order after the `file` node.
 */
export function extractFileFacts(options: {
    root: string;
    entry: SourceFileEntryType;
    sourcePaths?: ReadonlySet<string> | undefined;
    nestDtoIds?: ReadonlySet<string> | undefined;
}): FileFactsType {
    const { root, entry, sourcePaths, nestDtoIds } = options;
    const context: FileContextType = {
        root,
        exportedNodes: readExportedNodes(entry.sourceFile),
        hashSources: new Map(),
        sourcePaths,
        nestDtoIds,
        isJsxFile: JSX_FILE.test(entry.path),
        nextRoute: readNextRoute({
            filePath: entry.path,
            packagePath: entry.packagePath,
        }),
    };
    const drafts = entry.sourceFile
        .getStatements()
        .flatMap((statement) => readStatement(statement, context));
    const nodes: NodeFactType[] = [
        readFileNode({ root, entry }),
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

function readExportedNodes(sourceFile: SourceFile): Set<Node> {
    const exported = new Set<Node>();
    for (const declarations of sourceFile.getExportedDeclarations().values()) {
        for (const declaration of declarations) {
            exported.add(declaration);
        }
    }
    return exported;
}

function readFileNode(options: {
    root: string;
    entry: SourceFileEntryType;
}): FileNodeFactType {
    const { root, entry } = options;
    const reexports = new Set<string>();
    for (const declarations of entry.sourceFile
        .getExportedDeclarations()
        .values()) {
        for (const declaration of declarations) {
            if (declaration.getSourceFile() === entry.sourceFile) {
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
            owners: [...declaration.getOverloads(), declaration],
            bodies: [declaration.getBody()],
        },
    });
    addSignature(fact, declaration);
    addFrameworkKind({
        fact,
        fn: declaration,
        name: declaration.getName(),
        context,
    });
    return fact;
}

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
                owners: [...constructor.getOverloads(), constructor],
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
                    owners: [...member.getOverloads(), member],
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

/** Adds the constructor dependencies of a Nest module, controller or provider, and a module's lists. */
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

function addDecorators(
    fact: DeclarationDraftType,
    declaration: ClassDeclaration | MethodDeclaration,
): void {
    const decorators = declaration.getDecorators().map(formatDecorator);
    if (decorators.length > 0) {
        fact.decorators = decorators;
    }
}

function readAccessor(options: {
    member: GetAccessorDeclaration | SetAccessorDeclaration;
    exported: boolean;
    context: FileContextType;
    accessorFacts: Map<string, DeclarationDraftType>;
    members: DeclarationDraftType[];
}): void {
    const { member, exported, context, accessorFacts, members } = options;
    const key = `${member.isStatic() ? "static " : ""}${member.getName()}`;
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
        const { text, unresolved } = readTypeText({
            type: type.isLiteral() ? type.getBaseTypeOfLiteralType() : type,
            enclosingNode: declaration,
            typeNode: declaration.getTypeNode(),
        });
        fact.type = text;
        if (unresolved) {
            fact.typeUnresolved = true;
        }
        facts.push(fact);
    }
    return facts;
}

function readDefaultExpression(
    statement: ExportAssignment,
    context: FileContextType,
): DeclarationDraftType[] {
    if (statement.isExportEquals()) {
        return [];
    }
    const expression = statement.getExpression();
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
    addFrameworkKind({ fact, fn: expression, name: undefined, context });
    return [fact];
}

/**
 * Gives a function its React or Next.js kind. A hook or component keeps its
 * React kind unless the file's App Router role overrides it: the default
 * export of a page or layout, or an exported HTTP-method function of a route
 * handler. A component, page or layout lists `props` in place of `params`.
 */
function addFrameworkKind(options: {
    fact: DeclarationDraftType;
    fn: FunctionLikeType;
    name: string | undefined;
    context: FileContextType;
}): void {
    const { fact, fn, name, context } = options;
    const reactKind = detectReactKind({
        name,
        fn,
        isJsxFile: context.isJsxFile,
    });
    if (reactKind !== undefined) {
        fact.kind = reactKind;
    }
    const { nextRoute } = context;
    if (nextRoute?.kind === "next-route-handler") {
        if (
            fact.exported &&
            name !== undefined &&
            NEXT_HTTP_METHODS.has(name)
        ) {
            fact.kind = "next-route-handler";
            fact.http = { method: name, path: nextRoute.route };
        }
    } else if (nextRoute !== undefined && fact.id.endsWith("#default")) {
        fact.kind = nextRoute.kind;
        fact.route = nextRoute.route;
    }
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
    context.hashSources.set(draft, hashSource);
    return draft;
}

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

function readLine(node: Node): number {
    const nameNode = Node.hasName(node) ? node.getNameNode() : undefined;
    return (nameNode ?? node).getStartLineNumber();
}

function isExported(node: Node, context: FileContextType): boolean {
    return context.exportedNodes.has(node);
}

/**
 * Whether a function or method signature gets a node: the implementation,
 * or the first signature when there is no implementation (a `declare`
 * function or an abstract method).
 */
function isReadSignature(
    declaration: FunctionDeclaration | MethodDeclaration,
): boolean {
    if (!declaration.isOverload()) {
        return true;
    }
    return (
        declaration.getImplementation() === undefined &&
        declaration.getOverloads()[0] === declaration
    );
}

function addSignature(
    fact: DeclarationDraftType,
    declaration: SignatureNodeType,
): void {
    const overloads = declaration.getOverloads() as SignatureNodeType[];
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

function addReturnType(
    fact: DeclarationDraftType,
    signature: Node & {
        getReturnType: () => Type;
        getReturnTypeNode: () => TypeNode | undefined;
    },
): void {
    const { text, unresolved } = readTypeText({
        type: signature.getReturnType(),
        enclosingNode: signature,
        typeNode: signature.getReturnTypeNode(),
    });
    fact.returns = text;
    if (unresolved) {
        fact.returnsUnresolved = true;
    }
}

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
            generic.constraint = formatTypeText(constraint.getText());
        }
        const defaultType = typeParameter.getDefault();
        if (defaultType !== undefined) {
            generic.default = formatTypeText(defaultType.getText());
        }
        return generic;
    });
}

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
