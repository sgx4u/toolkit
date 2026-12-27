import { describe, expect, it } from "vitest";
import { readNextRoute } from "./read-next-route.js";

describe("readNextRoute", () => {
    it("reads pages, layouts and route handlers under app/ or src/app/", () => {
        expect(readNextRoute({ filePath: "app/page.tsx" })).toEqual({
            kind: "next-page",
            route: "/",
        });
        expect(
            readNextRoute({ filePath: "src/app/bookmarks/[id]/layout.tsx" }),
        ).toEqual({ kind: "next-layout", route: "/bookmarks/[id]" });
        expect(
            readNextRoute({ filePath: "src/app/api/bookmarks/route.ts" }),
        ).toEqual({ kind: "next-route-handler", route: "/api/bookmarks" });
        expect(readNextRoute({ filePath: "app/page.jsx" })?.kind).toBe(
            "next-page",
        );
    });

    it("drops route groups and parallel-route slots from the route", () => {
        expect(
            readNextRoute({
                filePath: "app/(marketing)/@modal/about/(team)/page.tsx",
            }),
        ).toEqual({ kind: "next-page", route: "/about" });
    });

    it("keeps the marker of an intercepting folder in the route", () => {
        expect(
            readNextRoute({
                filePath: "app/feed/@modal/(..)photos/[id]/page.tsx",
            }),
        ).toEqual({ kind: "next-page", route: "/feed/(..)photos/[id]" });
    });

    it("reads the path from the package folder", () => {
        expect(
            readNextRoute({
                filePath: "apps/web/src/app/cart/page.tsx",
                packagePath: "apps/web",
            }),
        ).toEqual({ kind: "next-page", route: "/cart" });
        expect(
            readNextRoute({ filePath: "app/page.tsx", packagePath: "." }),
        ).toEqual({ kind: "next-page", route: "/" });
        expect(
            readNextRoute({
                filePath: "apps/web/app/page.tsx",
                packagePath: "apps/other",
            }),
        ).toBeUndefined();
        expect(
            readNextRoute({ filePath: "apps/web/app/page.tsx" }),
        ).toBeUndefined();
    });

    it("gives undefined for other files, private folders, the Pages Router and other extensions", () => {
        for (const filePath of [
            "app/loading.tsx",
            "app/bookmarks/page.test.tsx",
            "app/_components/page.tsx",
            "pages/index.tsx",
            "src/features/app/page.tsx",
            "app/page.mdx",
            "app/page",
        ]) {
            expect(readNextRoute({ filePath })).toBeUndefined();
        }
    });
});
