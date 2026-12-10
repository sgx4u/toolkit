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
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { formatTypeText } from "../format-type-text/format-type-text.js";
import type { SourceFileEntryType } from "../list-source-files/list-source-files.js";
import { readParameters } from "../read-parameters/read-parameters.js";
import { readTypeText } from "../read-type-text/read-type-text.js";
import type {
    DeclarationNodeFactType,
    FileFactsType,
    FileNodeFactType,
    GenericFactType,
    NodeFactType,
} from "./extract-file-facts.type.js";

type SignatureNodeType =
    FunctionDeclaration | MethodDeclaration | ConstructorDeclaration;

type FileContextType = {
    root: string;
    exportedNodes: ReadonlySet<Node>;
};

/**
 * Reads one source file's declarations as facts: a `file` node, then one node per declaration.
 *
 * Covers functions (including arrow functions and function expressions
 * assigned to a `const`), classes with their methods, accessors and
 * constructor, interfaces, type aliases, enums and other constants. Each
 * node has its id, kind, line and exported flag; functions and methods add
 * parameters, return type, generics and an overload count. The `file` node
 * lists the declarations it re-exports from other files by their own ids.
 * Nothing is written to disk, and no value holds source code.
 *
 * @param options - The absolute repository root and the file from `listSourceFiles`.
 * @returns The file's facts, nodes in source order after the `file` node.
 */
export function extractFileFacts(options: {
    root: string;
    entry: SourceFileEntryType;
}): FileFactsType {
    const { root, entry } = options;
    const context: FileContextType = {
        root,
        exportedNodes: readExportedNodes(entry.sourceFile),
    };
    const nodes: NodeFactType[] = [
        readFileNode({ root, entry }),
        ...entry.sourceFile
            .getStatements()
            .flatMap((statement) => readStatement(statement, context)),
    ];
    return { file: entry.path, nodes };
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
    };
    if (reexports.size > 0) {
        fileNode.reexports = [...reexports].sort(compareCodeUnits);
    }
    return fileNode;
}

function readStatement(
    statement: Node,
    context: FileContextType,
): DeclarationNodeFactType[] {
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
): DeclarationNodeFactType {
    const fact = createNode({
        node: declaration,
        kind: "function",
        exported: isExported(declaration, context),
        context,
    });
    addSignature(fact, declaration);
    return fact;
}

function readClass(
    declaration: ClassDeclaration,
    context: FileContextType,
): DeclarationNodeFactType[] {
    const exported = isExported(declaration, context);
    const classFact = createNode({
        node: declaration,
        kind: "class",
        exported,
        context,
    });
    addGenerics(classFact, declaration.getTypeParameters());
    const members: DeclarationNodeFactType[] = [];
    // getConstructors() returns the implementation only, not overload signatures.
    for (const constructor of declaration.getConstructors()) {
        const fact = createNode({
            node: constructor,
            kind: "method",
            exported,
            context,
        });
        addSignature(fact, constructor);
        addMemberFlags(fact, constructor);
        members.push(fact);
    }
    const accessorFacts = new Map<string, DeclarationNodeFactType>();
    for (const member of declaration.getMembers()) {
        if (Node.isMethodDeclaration(member) && isReadSignature(member)) {
            const fact = createNode({
                node: member,
                kind: "method",
                exported,
                context,
            });
            addSignature(fact, member);
            addMemberFlags(fact, member);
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

function readAccessor(options: {
    member: GetAccessorDeclaration | SetAccessorDeclaration;
    exported: boolean;
    context: FileContextType;
    accessorFacts: Map<string, DeclarationNodeFactType>;
    members: DeclarationNodeFactType[];
}): void {
    const { member, exported, context, accessorFacts, members } = options;
    const key = `${member.isStatic() ? "static " : ""}${member.getName()}`;
    let fact = accessorFacts.get(key);
    if (fact === undefined) {
        fact = createNode({ node: member, kind: "method", exported, context });
        addMemberFlags(fact, member);
        accessorFacts.set(key, fact);
        members.push(fact);
    }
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
): DeclarationNodeFactType[] {
    const fact = createNode({
        node: declaration,
        kind: "type",
        exported: isExported(declaration, context),
        context,
    });
    if (!Node.isEnumDeclaration(declaration)) {
        addGenerics(fact, declaration.getTypeParameters());
    }
    return [fact];
}

function readConstants(
    statement: VariableStatement,
    context: FileContextType,
): DeclarationNodeFactType[] {
    if (statement.getDeclarationKind() !== "const") {
        return [];
    }
    const facts: DeclarationNodeFactType[] = [];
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
            });
            fact.params = readParameters(initializer.getParameters());
            addReturnType(fact, initializer);
            addGenerics(fact, initializer.getTypeParameters());
            facts.push(fact);
            continue;
        }
        const fact = createNode({
            node: declaration,
            kind: "const",
            exported,
            context,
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
): DeclarationNodeFactType[] {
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
    });
    fact.params = readParameters(expression.getParameters());
    addReturnType(fact, expression);
    addGenerics(fact, expression.getTypeParameters());
    return [fact];
}

function createNode(options: {
    node: Node;
    kind: DeclarationNodeFactType["kind"];
    exported: boolean;
    context: FileContextType;
}): DeclarationNodeFactType {
    const { node, kind, exported, context } = options;
    const id = buildNodeId({ root: context.root, node });
    if (id === undefined) {
        throw new Error(
            `No node id for a ${kind} at line ${node.getStartLineNumber()} of ${node.getSourceFile().getFilePath()}.`,
        );
    }
    return { id, kind, line: readLine(node), exported };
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
    fact: DeclarationNodeFactType,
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
    fact: DeclarationNodeFactType,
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
    fact: DeclarationNodeFactType,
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
    fact: DeclarationNodeFactType,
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
