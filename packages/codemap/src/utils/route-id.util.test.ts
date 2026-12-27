import { describe, expect, it } from "vitest";
import { buildRouteId } from "./route-id.util.js";

describe("buildRouteId", () => {
    const route = { method: "GET", path: "/health" };
    const web = { id: "pkg:web", path: "apps/web" };
    const admin = { id: "pkg:admin", path: "apps/admin" };

    it("names only the method and path with one package", () => {
        expect(
            buildRouteId({ ...route, file: "apps/web/a.ts", packages: [web] }),
        ).toBe("route:GET /health");
    });

    it("names the file's package with more than one", () => {
        expect(
            buildRouteId({
                ...route,
                file: "apps/admin/a.ts",
                packages: [web, admin],
            }),
        ).toBe("route:admin GET /health");
    });
});
