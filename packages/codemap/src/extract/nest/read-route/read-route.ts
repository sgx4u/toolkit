import { Node } from "ts-morph";
import type { ClassDeclaration, Expression, MethodDeclaration } from "ts-morph";
import type { HttpFactType } from "../../extract-file-facts/extract-file-facts.type.js";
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
]);

/** A path segment read from a decorator argument. */
type PathPartType = { path: string; resolved: boolean };

/**
 * The route prefix of a controller, from `@Controller("prefix")` or
 * `@Controller({ path: "prefix" })`; empty when there is none.
 *
 * @param declaration - A class with a Nest `@Controller()` decorator.
 * @returns The prefix, and whether it could be read.
 */
export function readControllerPrefix(
    declaration: ClassDeclaration,
): PathPartType {
    const decorator = declaration
        .getDecorators()
        .find((candidate) => readNestDecoratorName(candidate) === "Controller");
    const [argument] = decorator?.getArguments() ?? [];
    if (Node.isObjectLiteralExpression(argument)) {
        const pathProperty = argument.getProperty("path");
        return Node.isPropertyAssignment(pathProperty)
            ? readPathPart(pathProperty.getInitializer())
            : { path: "", resolved: true };
    }
    return readPathPart(argument);
}

/**
 * The HTTP method and full path of a controller method with a Nest route
 * decorator, or `undefined` when it has none.
 *
 * The path joins the controller prefix and the route path with one `/`
 * and starts with `/`: `@Controller("bookmarks")` with `@Get(":id")` gives
 * `/bookmarks/:id`, and no prefix gives `/:id`. A prefix or path that is
 * not a string literal or a constant of a string literal type sets
 * `pathUnresolved`.
 *
 * @param options - The method, and its controller's prefix from `readControllerPrefix`.
 * @returns The HTTP fact, or `undefined`.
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

function readPathPart(argument: Node | undefined): PathPartType {
    if (argument === undefined) {
        return { path: "", resolved: true };
    }
    if (
        Node.isStringLiteral(argument) ||
        Node.isNoSubstitutionTemplateLiteral(argument)
    ) {
        return { path: argument.getLiteralValue(), resolved: true };
    }
    const type = (argument as Expression).getType();
    return type.isStringLiteral()
        ? { path: String(type.getLiteralValue()), resolved: true }
        : { path: "", resolved: false };
}

function joinRoutePath(parts: readonly string[]): string {
    const segments = parts
        .flatMap((part) => part.split("/"))
        .filter((segment) => segment !== "");
    return `/${segments.join("/")}`;
}
