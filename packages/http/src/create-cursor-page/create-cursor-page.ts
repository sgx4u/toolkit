import { serializeTypedJson } from "@sgx4u/json";
import { encodeBase64Url } from "@sgx4u/string";
import type {
    CreateCursorPageArgumentsType,
    CursorPageType,
} from "./create-cursor-page.type.js";

/**
 * Makes one page of an API that pages by cursor, from one row more than the
 * page holds.
 *
 * Ask the database for `pageSize + 1` rows after the cursor of the request.
 * Unlike a page number, a cursor skips and repeats nothing when rows are added
 * or removed between two requests, and the query stays fast deep in the list.
 * Sort by something unique, such as the date and then the id, or rows that tie
 * at the end of a page are lost. The cursor is encoded, not signed: a caller
 * can read and change it.
 *
 * @throws {@link RangeError} When `pageSize` is not a positive integer.
 * @throws {@link TypeError} When `getCursor` gives `undefined` or a value that
 * `serializeTypedJson` cannot write, such as a class instance or a function.
 * @example
 * createCursorPage({ items: [{ id: 1 }, { id: 2 }, { id: 3 }], pageSize: 2, getCursor: ({ id }) => id }).items // [{ id: 1 }, { id: 2 }]
 * createCursorPage({ items: [{ id: 1 }], pageSize: 2, getCursor: ({ id }) => id }) // { items: [{ id: 1 }], hasNextPage: false }
 * @see {@link parseCursor} Reads the cursor of the next request.
 */
export function createCursorPage<Item>({
    items,
    pageSize,
    getCursor,
}: CreateCursorPageArgumentsType<Item>): CursorPageType<Item> {
    if (!Number.isInteger(pageSize) || pageSize < 1) {
        throw new RangeError(
            `createCursorPage: pageSize must be a positive integer, received ${pageSize}`,
        );
    }

    const page = items.slice(0, pageSize);
    if (items.length <= pageSize) return { items: page, hasNextPage: false };

    const cursor = getCursor(page.at(-1)!);
    const text = serializeTypedJson(cursor);
    // `parseCursor` reads a cursor of `undefined` as the first page again.
    if (cursor === undefined || text === undefined) {
        throw new TypeError(
            "createCursorPage: getCursor must return plain data, dates or bigints",
        );
    }

    return {
        items: page,
        hasNextPage: true,
        nextCursor: encodeBase64Url(text),
    };
}
