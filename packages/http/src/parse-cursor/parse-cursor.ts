import { parseTypedJson } from "@sgx4u/json";
import { decodeBase64Url } from "@sgx4u/string";

/**
 * Reads a cursor that `createCursorPage` made, with its dates and bigints.
 *
 * A missing or empty cursor, as on the first request, gives `undefined`, and so
 * does text that is not a cursor. Check the shape of the result before you use
 * it in a query: the caller of an API can send any value. Nothing throws.
 *
 * @example
 * parseCursor(createCursorPage({ items: [{ id: 7 }, { id: 8 }], pageSize: 1, getCursor: ({ id }) => ({ id }) }).nextCursor) // { id: 7 }
 * parseCursor("not a cursor") // undefined
 * @see {@link createCursorPage} Makes a page and the cursor of the next one.
 */
export function parseCursor(cursor: string | null | undefined): unknown {
    const text = cursor ? decodeBase64Url(cursor) : undefined;

    return text === undefined ? undefined : parseTypedJson(text);
}
