/** A waiting line: first in, first out, and any item can leave early. */
export type LineType<Item> = {
    add: (item: Item) => void;
    delete: (item: Item) => void;
    /** The item that waits longest, which stays in the line. */
    first: () => Item | undefined;
};

/**
 * Creates an empty waiting line of distinct items, each added once.
 *
 * One iterator goes along the line for its whole life. A new one for each call
 * of `first` would step over every item deleted before it, so a long line would
 * take quadratic time.
 */
export function createLine<Item extends object>(): LineType<Item> {
    const waiting = new Set<Item>();
    let order = waiting.values();
    let head: Item | undefined;

    return {
        add: (item) => {
            waiting.add(item);
        },
        delete: (item) => {
            waiting.delete(item);
        },
        first: () => {
            while (head === undefined || !waiting.has(head)) {
                head = order.next().value;
                if (head !== undefined) continue;

                // The line is empty, and an iterator that has ended stays so.
                order = waiting.values();
                return undefined;
            }

            return head;
        },
    };
}
