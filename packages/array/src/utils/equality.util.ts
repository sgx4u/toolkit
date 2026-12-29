import type { EqualsType } from "../types/equals.type.js";

/** The default equality: `===`, except that `NaN` equals `NaN`. */
export function sameValueZero({
    left,
    right,
}: {
    left: unknown;
    right: unknown;
}): boolean {
    return left === right || (left !== left && right !== right);
}

/** A growing set of items that answers "is an equal item already in it?". */
export type MembershipType<Item> = {
    /** Whether an equal item is already a member. */
    has: (item: Item) => boolean;
    /** Adds an item as a member. */
    add: (item: Item) => void;
};

/**
 * Builds an empty membership. The default equality uses a `Set`, so `has` is
 * constant time; a custom `equals` scans the members.
 *
 * Pass `membersAreLater` as true when the members come from a later input than
 * the items passed to `has`, so the item is `left` and the member is `right`.
 */
export function createMembership<Item>(
    equals: EqualsType<Item>,
    membersAreLater = false,
): MembershipType<Item> {
    if (equals === sameValueZero) {
        const members = new Set<Item>();
        return {
            has: (item) => members.has(item),
            add: (item) => {
                members.add(item);
            },
        };
    }

    const members: Item[] = [];

    return {
        has: (item) =>
            members.some((member) =>
                membersAreLater
                    ? equals({ left: item, right: member })
                    : equals({ left: member, right: item }),
            ),
        add: (item) => {
            members.push(item);
        },
    };
}
