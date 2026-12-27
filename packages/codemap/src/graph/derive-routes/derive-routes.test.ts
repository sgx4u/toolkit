import { describe, expect, it } from "vitest";
import { createFacts } from "../../../test/create-facts.js";
import { deriveRoutes } from "./derive-routes.js";

describe("deriveRoutes", () => {
    it("lists each method and path once, with every handler", () => {
        const http = { method: "GET", path: "/links" };
        const facts = [
            createFacts("src/a.ts", { plain: {}, "A.list": { http } }),
            createFacts("src/b.ts", {
                GET: { http },
                POST: { http: { method: "POST", path: "/links" } },
            }),
        ];

        expect(deriveRoutes(facts, [])).toEqual([
            {
                id: "route:GET /links",
                http,
                file: "src/a.ts",
                handlers: ["src/a.ts#A.list", "src/b.ts#GET"],
            },
            {
                id: "route:POST /links",
                http: { method: "POST", path: "/links" },
                file: "src/b.ts",
                handlers: ["src/b.ts#POST"],
            },
        ]);
    });
});

describe("deriveRoutes on a handler of several methods", () => {
    it("lists each of its methods", () => {
        const facts = [
            createFacts("src/a.ts", {
                handler: {
                    http: {
                        method: "GET",
                        otherMethods: ["POST"],
                        path: "/auth",
                    },
                },
            }),
        ];

        expect(
            deriveRoutes(facts, []).map(({ id, http }) => [id, http]),
        ).toEqual([
            ["route:GET /auth", { method: "GET", path: "/auth" }],
            ["route:POST /auth", { method: "POST", path: "/auth" }],
        ]);
    });
});

describe("deriveRoutes with more than one package", () => {
    it("keeps the same route of two apps apart", () => {
        const http = { method: "GET", path: "/health" };
        const facts = [
            createFacts("apps/web/a.ts", { GET: { http } }),
            createFacts("apps/admin/a.ts", { GET: { http } }),
        ];
        const routes = deriveRoutes(facts, [
            { id: "pkg:web", path: "apps/web" },
            { id: "pkg:admin", path: "apps/admin" },
        ]);

        expect(routes.map(({ id, file }) => [id, file])).toEqual([
            ["route:web GET /health", "apps/web/a.ts"],
            ["route:admin GET /health", "apps/admin/a.ts"],
        ]);
    });
});
