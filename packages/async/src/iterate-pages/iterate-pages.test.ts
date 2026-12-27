import { describe, expect, it, vi } from "vitest";
import { iteratePages } from "./iterate-pages.js";

type PageType = { items: number[]; next?: string | null };

const pages: Record<string, PageType> = {
    first: { items: [1, 2], next: "b" },
    b: { items: [3], next: "c" },
    c: { items: [], next: null },
};

/** Loads a page of `pages`. */
async function getPage({
    cursor,
}: {
    cursor: string | undefined;
}): Promise<PageType> {
    return pages[cursor ?? "first"] as PageType;
}

const getNextCursor = (page: PageType): string | null | undefined => page.next;

/** Reads the items of every page. */
async function collect(source: AsyncIterable<PageType>): Promise<number[][]> {
    const items: number[][] = [];
    for await (const page of source) items.push(page.items);

    return items;
}

describe("iteratePages", () => {
    it("loads pages until there is no next cursor", async () => {
        await expect(
            collect(iteratePages({ getPage, getNextCursor })),
        ).resolves.toEqual([[1, 2], [3], []]);
    });

    it("starts at initialCursor and stops after maximumPages", async () => {
        await expect(
            collect(
                iteratePages({ getPage, getNextCursor, initialCursor: "b" }),
            ),
        ).resolves.toEqual([[3], []]);
        await expect(
            collect(iteratePages({ getPage, getNextCursor, maximumPages: 1 })),
        ).resolves.toEqual([[1, 2]]);
        await expect(
            collect(iteratePages({ getPage, getNextCursor, maximumPages: 2 })),
        ).resolves.toEqual([[1, 2], [3]]);
    });

    it("loads no page the loop does not ask for", async () => {
        const load = vi.fn(getPage);
        for await (const _page of iteratePages({
            getPage: load,
            getNextCursor,
        })) {
            break;
        }

        expect(load).toHaveBeenCalledOnce();
    });

    it("takes the cursor before the loop can change the page", async () => {
        const items: number[] = [];
        for await (const page of iteratePages<PageType>({
            getPage,
            getNextCursor,
        })) {
            items.push(...page.items);
            delete page.next;
        }

        expect(items).toEqual([1, 2, 3]);
    });

    it("takes an empty next cursor as the end", async () => {
        await expect(
            collect(
                iteratePages({
                    getPage: async () => ({ items: [1], next: "" }),
                    getNextCursor,
                }),
            ),
        ).resolves.toEqual([[1]]);
    });

    it("rejects when the cursor does not move", async () => {
        await expect(
            collect(
                iteratePages({
                    getPage: async () => ({ items: [1], next: "x" }),
                    getNextCursor,
                }),
            ),
        ).rejects.toThrow(
            new RangeError(
                "iteratePages: getNextCursor must return a new cursor, received x again",
            ),
        );
    });

    it("rejects with a RangeError for a repeated object cursor", async () => {
        const cursor = Object.create(null) as object;
        const pages = iteratePages<object, object>({
            getPage: async () => ({}),
            getNextCursor: () => cursor,
        });
        const read = async (): Promise<void> => {
            for await (const page of pages) void page;
        };

        await expect(read()).rejects.toThrow(
            new RangeError(
                "iteratePages: getNextCursor must return a new cursor, received the same object again",
            ),
        );
    });

    it("passes the signal on and ends with its reason", async () => {
        const controller = new AbortController();
        const result = collect(
            iteratePages({
                getPage: ({ signal }) => {
                    expect(signal).toBe(controller.signal);
                    return new Promise<PageType>(() => undefined);
                },
                getNextCursor,
                signal: controller.signal,
            }),
        );
        controller.abort("stop");

        await expect(result).rejects.toBe("stop");
    });

    it("rejects for a maximumPages of 0", async () => {
        await expect(
            collect(
                iteratePages({
                    getPage: async () => ({ items: [], next: null }) as never,
                    getNextCursor,
                    maximumPages: 0,
                }),
            ),
        ).rejects.toThrow(
            new RangeError(
                "iteratePages: maximumPages must be a positive integer or Infinity, received 0",
            ),
        );
    });

    it("fails when the next cursor is NaN twice", async () => {
        const pages = iteratePages({
            initialCursor: 0,
            getPage: async () => ({}),
            getNextCursor: () => Number.NaN,
        });
        const read = async (): Promise<void> => {
            for await (const page of pages) void page;
        };

        await expect(read()).rejects.toThrow(RangeError);
    });
});
