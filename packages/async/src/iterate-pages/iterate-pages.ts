import { runUntilAbort } from "../utils/abort.util.js";
import { assertCount } from "../utils/assert.util.js";
import type { IteratePagesArgumentsType } from "./iterate-pages.type.js";

/**
 * Loads the pages of a list one after another, until there is no next cursor.
 *
 * Use it to read every record of an API or a table that gives a cursor, a
 * token or a next link with each page. A page is loaded only when the loop
 * asks for it, so leaving the loop early loads no more. A cursor that is the
 * same as the one before fails instead of loading the same page forever. An
 * object cursor is the same only when it is the same object; `maximumPages`
 * limits any loop.
 *
 * @throws As a rejection of the loop, the error of `getPage`, the reason of `signal`, or a `RangeError` when `getNextCursor` gives the cursor of the page just loaded, or when `maximumPages` is not a positive integer or `Infinity`.
 * @example
 * const names = ["Ada", "Bo", "Cy"];
 * const pages = iteratePages({
 *     initialCursor: 0,
 *     getPage: async ({ cursor = 0 }) => ({ name: names[cursor], next: cursor + 1 }),
 *     getNextCursor: (page) => (page.next < names.length ? page.next : undefined),
 * });
 * for await (const page of pages) console.log(page.name); // "Ada", "Bo", "Cy"
 * @see {@link poll} Asks again until a result is ready.
 */
export async function* iteratePages<Page, Cursor = string>({
    getPage,
    getNextCursor,
    initialCursor,
    maximumPages = Number.POSITIVE_INFINITY,
    signal,
}: IteratePagesArgumentsType<Page, Cursor>): AsyncGenerator<
    Page,
    void,
    undefined
> {
    assertCount({
        functionName: "iteratePages",
        name: "maximumPages",
        value: maximumPages,
    });

    let cursor = initialCursor;
    for (let count = 1; ; count += 1) {
        const request = { cursor, signal };
        const page = await runUntilAbort(() => getPage(request), signal);
        // Read first: the loop may change the page, such as sort its items.
        const next = getNextCursor(page);
        yield page;

        if (next === undefined || next === null || next === "") return;
        if (count >= maximumPages) return;
        if (Object.is(next, cursor)) {
            // An object may have no text form, such as one without a prototype.
            const received =
                typeof next === "object" ? "the same object" : String(next);
            throw new RangeError(
                `iteratePages: getNextCursor must return a new cursor, received ${received} again`,
            );
        }

        cursor = next;
    }
}
