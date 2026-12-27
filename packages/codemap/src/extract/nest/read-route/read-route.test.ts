import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../../test/in-memory-source-files.js";
import { readControllerPrefix, readRoute } from "./read-route.js";

const NEST_IMPORT =
    'import { All, Controller, Delete, Get, Head, HttpCode, Options, Patch, Post, Put, Sse } from "@nestjs/common";';

function routesOf(
    controller: string,
    methods: readonly string[],
): ReturnType<typeof readRoute>[] {
    const declaration = createInMemorySourceFile(
        [
            NEST_IMPORT,
            'const PREFIX = "accounts";',
            "let mutable: string = String(1);",
            controller,
            "export class Subject {",
            ...methods.map(
                (method, index) => `    ${method} method${index}() {}`,
            ),
            "}",
        ].join("\n"),
    ).getClassOrThrow("Subject");
    const prefix = readControllerPrefix(declaration);
    return declaration
        .getMethods()
        .map((method) => readRoute({ method, prefix }));
}

describe("readRoute", () => {
    it("joins the controller prefix and the route path", () => {
        expect(
            routesOf('@Controller("bookmarks")', ['@Get(":id")', "@Post()"]),
        ).toEqual([
            { method: "GET", path: "/bookmarks/:id" },
            { method: "POST", path: "/bookmarks" },
        ]);
    });

    it("starts a route of a controller with no prefix at /", () => {
        expect(routesOf("@Controller()", ['@Get(":id")', "@Get()"])).toEqual([
            { method: "GET", path: "/:id" },
            { method: "GET", path: "/" },
        ]);
    });

    it("reads a prefix from an options object, and joins slashes once", () => {
        expect(
            routesOf('@Controller({ path: "/bookmarks/" })', ['@Get("/:id/")']),
        ).toEqual([{ method: "GET", path: "/bookmarks/:id" }]);
        expect(
            routesOf('@Controller({ host: "api" })', ['@Get(":id")']),
        ).toEqual([{ method: "GET", path: "/:id" }]);
    });

    it("maps every Nest route decorator to its HTTP method", () => {
        expect(
            routesOf("@Controller()", [
                "@Get()",
                "@Post()",
                "@Put()",
                "@Patch()",
                "@Delete()",
                "@Options()",
                "@Head()",
                "@All()",
                "@Sse()",
            ]).map((route) => route?.method),
        ).toEqual([
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS",
            "HEAD",
            "ALL",
            "GET",
        ]);
    });

    it("reads a template literal and a string constant, and flags any other path", () => {
        expect(
            routesOf("@Controller(PREFIX)", ["@Get(`:id`)", "@Get(mutable)"]),
        ).toEqual([
            { method: "GET", path: "/accounts/:id" },
            {
                method: "GET",
                path: "/accounts/<mutable>",
                pathUnresolved: true,
            },
        ]);
        expect(routesOf("@Controller(mutable)", ['@Get(":id")'])).toEqual([
            { method: "GET", path: "/<mutable>/:id", pathUnresolved: true },
        ]);
    });

    it("writes the text of an unread path, so it never equals a read one", () => {
        expect(
            routesOf('@Controller("users")', [
                '@Get(["a", "b"])',
                "@Get(`${mutable}/x`)",
            ]).map((route) => route?.path),
        ).toEqual(['/users/<["a", "b"]>', "/users/<${mutable}/x>"]);
    });

    it("reads a prefix in shorthand or a const options object, and flags a spread", () => {
        const path = (controller: string): string | undefined =>
            routesOf(controller, ["@Get()"])[0]?.path;

        expect(path('const path = "users";\n@Controller({ path })')).toBe(
            "/users",
        );
        expect(
            path('const options = { path: "users" };\n@Controller(options)'),
        ).toBe("/users");
        expect(path("@Controller({ path: mutable })")).toBe("/<mutable>");
        expect(
            path('const base = { path: "users" };\n@Controller({ ...base })'),
        ).toBe("/<...base>");
    });

    it("gives no route to a method without a route decorator", () => {
        expect(
            routesOf('@Controller("bookmarks")', ["@HttpCode(204)", ""]),
        ).toEqual([undefined, undefined]);
    });
});
