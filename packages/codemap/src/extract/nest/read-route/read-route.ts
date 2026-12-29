import { Node } from "ts-morph";
import type { ClassDeclaration, Expression, MethodDeclaration } from "ts-morph";
import type { HttpFactType } from "../../extract-file-facts/extract-file-facts.type.js";
import { formatWithoutFunctions } from "../../format-without-functions/format-without-functions.js";
import { readConstValue } from "../../read-const-value/read-const-value.js";
import { readNestDecoratorName } from "../read-nest-decorator/read-nest-decorator.js";

/** Nest route decorators and the HTTP method each one serves. */
const HTTP_METHODS: ReadonlyMap<string, string> = new Map([
    ["Get", "GET"],
    ["Post", "POST"],
    ["Put", "PUT"],
    ["Patch", "PATCH"],
    ["Delete", "DELETE"],
    ["Options", "OPTIONS"],
    ["Head", "HEAD"],
    ["All", "ALL"],
    ["Sse", "GET"],
]);

/** A path segment read from a decorator argument. */
type PathPartType = { path: string; resolved: boolean };

/**
 * The route prefix of a controller, from `@Controller("prefix")` or
 * `@Controller({ path: "prefix" })`; empty when there is none. A spread in
 * options that name no `path` may hold one, so it counts as unread.
 */
export function readControllerPrefix(
    declaration: ClassDeclaration,
): PathPartType {
    const decorator = declaration
        .getDecorators()
        .find((candidate) => readNestDecoratorName(candidate) === "Controller");
    const [argument] = decorator?.getArguments() ?? [];
    const options =
        argument === undefined
            ? undefined
            : readConstValue(argument as Expression);

    if (!Node.isObjectLiteralExpression(options)) {
        return readPathPart(argument);
    }

    const property = options.getProperty("path");
    if (Node.isPropertyAssignment(property)) {
        return readPathPart(property.getInitializer());
    }
    if (Node.isShorthandPropertyAssignment(property)) {
        return readPathPart(property.getNameNode());
    }

    const spread = options
        .getProperties()
        .find((candidate) => Node.isSpreadAssignment(candidate));

    return spread === undefined
        ? { path: "", resolved: true }
        : toUnreadPart(spread);
}

/**
 * The HTTP method and full path of a controller method with a Nest route
 * decorator, or `undefined` when it has none.
 */
export function readRoute(options: {
    method: MethodDeclaration;
    prefix: PathPartType;
}): HttpFactType | undefined {
    const { method, prefix } = options;
    for (const decorator of method.getDecorators()) {
        const httpMethod = HTTP_METHODS.get(
            readNestDecoratorName(decorator) ?? "",
        );
        if (httpMethod === undefined) {
            continue;
        }

        const route = readPathPart(decorator.getArguments()[0]);
        const http: HttpFactType = {
            method: httpMethod,
            path: joinRoutePath([prefix.path, route.path]),
        };
        if (!prefix.resolved || !route.resolved) {
            http.pathUnresolved = true;
        }

        return http;
    }

    return undefined;
}

/** Reads one decorator argument as a path; no argument is an empty one. */
function readPathPart(argument: Node | undefined): PathPartType {
    if (argument === undefined) {
        return { path: "", resolved: true };
    }

    const value = readConstValue(argument as Expression);
    if (
        Node.isStringLiteral(value) ||
        Node.isNoSubstitutionTemplateLiteral(value)
    ) {
        return { path: value.getLiteralValue(), resolved: true };
    }

    const type = value.getType();

    return type.isStringLiteral()
        ? { path: String(type.getLiteralValue()), resolved: true }
        : toUnreadPart(argument);
}

/**
 * The written text of a path that cannot be read, in `<…>`, so a route shows
 * what is missing and never takes the id of a path that was read.
 */
function toUnreadPart(node: Node): PathPartType {
    const text = formatWithoutFunctions(node).replaceAll("`", "");

    return { path: `<${text}>`, resolved: false };
}

/** Joins paths with one `/` between their segments and one in front. */
function joinRoutePath(parts: readonly string[]): string {
    const segments = parts
        .flatMap((part) => part.split("/"))
        .filter((segment) => segment !== "");

    return `/${segments.join("/")}`;
}
