import type { FlattenTreeArgumentsType } from "./flatten-tree.type.js";
import { readItem } from "../utils/array.util.js";
import { typeError } from "../utils/errors.util.js";
import { assertFunction } from "../utils/iteratee.util.js";
import {
    readArray,
    readArrayArguments,
} from "../utils/argument-record.util.js";

/**
 * Walks a forest in depth-first pre-order and returns the nodes.
 *
 * Each node is emitted before its children. `getChildren` wins over
 * `childrenKey` when it is provided. `childrenKey` defaults to
 * `"children"`. Missing or non-array children make the node a leaf. If an
 * object node is already on the current path, that visit is skipped, so a
 * cycle does not throw or loop. Only object nodes are tracked. The input
 * is not mutated.
 *
 * A bare array is the same as `{ array }`.
 *
 * @returns The nodes in pre-order, or `undefined` when `array` is not an array.
 * @throws {@link TypeError} When `getChildren` is present and is not a function, or when `childrenKey` is present and is not a string.
 */
export function flattenTree<Item>(array: readonly Item[]): Item[] | undefined;
export function flattenTree<Item>(
    flattenTreeArguments: FlattenTreeArgumentsType<Item>,
): Item[] | undefined;
export function flattenTree(
    flattenTreeArguments:
        null | undefined | string | number | boolean | bigint | symbol,
): undefined;
export function flattenTree(
    flattenTreeArguments: object,
): unknown[] | undefined;
export function flattenTree(
    flattenTreeArguments: unknown,
): unknown[] | undefined {
    const resolved =
        readArrayArguments<FlattenTreeArgumentsType<unknown>>(
            flattenTreeArguments,
        );
    if (resolved === undefined) return undefined;
    if (resolved.getChildren !== undefined) {
        assertFunction({
            functionName: "flattenTree",
            name: "getChildren",
            value: resolved.getChildren,
        });
    }
    if (
        resolved.childrenKey !== undefined &&
        typeof resolved.childrenKey !== "string"
    ) {
        throw typeError({
            functionName: "flattenTree",
            name: "childrenKey",
            requirement: "a string",
            received: resolved.childrenKey,
        });
    }

    const array = readArray(resolved.array);
    if (array === undefined) return undefined;

    const childrenKey =
        resolved.childrenKey === undefined ? "children" : resolved.childrenKey;
    const getChildren =
        resolved.getChildren === undefined
            ? undefined
            : (resolved.getChildren as (node: unknown) => unknown);
    return walkForest({ array, childrenKey, getChildren });
}

/**
 * Emits every node, then its children, skipping objects already on the path.
 *
 * The walk keeps its own stack of child lists instead of recursing, so a
 * deep tree cannot overflow the call stack. An object already on `path` is
 * skipped. An object leaves the path after its children, so a later branch
 * can visit it again.
 *
 * @param childrenKey - Property used when `getChildren` is omitted.
 * @param getChildren - Optional child reader. It wins over `childrenKey`.
 * @returns The nodes in pre-order.
 */
function walkForest({
    array,
    childrenKey,
    getChildren,
}: {
    array: readonly unknown[];
    childrenKey: string;
    getChildren: ((node: unknown) => unknown) | undefined;
}): unknown[] {
    const result: unknown[] = [];
    const path = new Set<object>();
    const stack: ChildListType[] = [
        { children: array, next: 0, owner: undefined },
    ];

    while (stack.length > 0) {
        const level = stack[stack.length - 1] as ChildListType;
        if (level.next >= level.children.length) {
            stack.pop();
            if (level.owner !== undefined) path.delete(level.owner);
            continue;
        }

        const node = readItem({ array: level.children, index: level.next });
        level.next += 1;
        const tracked = isObjectNode(node);
        if (tracked && path.has(node)) continue;

        result.push(node);
        const children = readChildren({ node, childrenKey, getChildren });
        if (children === undefined) continue;

        if (tracked) path.add(node);
        stack.push({
            children,
            next: 0,
            owner: tracked ? node : undefined,
        });
    }

    return result;
}

/** One list of siblings being walked, and the node that owns it. */
type ChildListType = {
    children: readonly unknown[];
    next: number;
    owner: object | undefined;
};

/**
 * @param childrenKey - Property used when `getChildren` is omitted.
 * @param getChildren - Optional child reader. It wins over `childrenKey`.
 * @returns The child array, or `undefined` when the node is a leaf.
 */
function readChildren({
    node,
    childrenKey,
    getChildren,
}: {
    node: unknown;
    childrenKey: string;
    getChildren: ((node: unknown) => unknown) | undefined;
}): readonly unknown[] | undefined {
    if (getChildren !== undefined) {
        const children = getChildren(node);
        return Array.isArray(children) ? children : undefined;
    }

    if (!isObjectNode(node)) return undefined;

    const children = (node as Record<string, unknown>)[childrenKey];
    return Array.isArray(children) ? children : undefined;
}

/**
 * @returns `true` when `node` can take part in a cycle.
 */
function isObjectNode(node: unknown): node is object {
    return typeof node === "object" && node !== null;
}
