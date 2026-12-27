import { describe, expect, it } from "vitest";
import { parseCursor } from "../parse-cursor/parse-cursor.js";
import { createCursorPage } from "./create-cursor-page.js";

type RowType = { id: bigint; createdAt: Date };

const rows: RowType[] = [5n, 4n, 3n, 2n, 1n].map((id) => ({
    id,
    // Two rows share each date, so the id has to break the tie.
    createdAt: new Date(Math.ceil(Number(id) / 2) * 1000),
}));

/** Loads the rows after a cursor, as a database would. */
function findRows(cursor: string | undefined, take: number): RowType[] {
    const after = parseCursor(cursor) as RowType | undefined;

    return rows
        .filter(
            ({ id, createdAt }) =>
                after === undefined ||
                createdAt < after.createdAt ||
                (+createdAt === +after.createdAt && id < after.id),
        )
        .slice(0, take);
}

describe("createCursorPage", () => {
    it("walks a list with dates and bigints without a gap", () => {
        const seen: RowType[][] = [];
        let cursor: string | undefined;
        do {
            const page = createCursorPage({
                items: findRows(cursor, 3),
                pageSize: 2,
                getCursor: ({ id, createdAt }) => ({ id, createdAt }),
            });
            seen.push(page.items);
            expect(page.hasNextPage).toBe(page.nextCursor !== undefined);
            if (page.nextCursor !== undefined) {
                expect(page.nextCursor).toMatch(/^[\w-]+$/);
            }
            cursor = page.nextCursor;
        } while (cursor !== undefined);

        expect(seen.map((items) => items.length)).toEqual([2, 2, 1]);
        expect(seen.flat()).toEqual(rows);
    });

    it("has no next page when the rows fit, or there are none", () => {
        const getCursor = (item: number): number => item;
        expect(
            createCursorPage({ items: [1, 2], pageSize: 2, getCursor }),
        ).toEqual({ items: [1, 2], hasNextPage: false });
        expect(createCursorPage({ items: [], pageSize: 2, getCursor })).toEqual(
            { items: [], hasNextPage: false },
        );
    });

    it("refuses a page size or a cursor it cannot use", () => {
        for (const pageSize of [0, -1, 1.5, Number.NaN]) {
            expect(() =>
                createCursorPage({ items: [1], pageSize, getCursor: String }),
            ).toThrow(RangeError);
        }
        for (const cursor of [() => 1, undefined]) {
            expect(() =>
                createCursorPage({
                    items: [1, 2],
                    pageSize: 1,
                    getCursor: () => cursor,
                }),
            ).toThrow(TypeError);
        }
    });
});
