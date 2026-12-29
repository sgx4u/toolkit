import { walkValues } from "../utils/walk.util.js";
import type { WalkObjectArgumentsType } from "./walk-object.type.js";

/**
 * Calls a function for every value inside an object, however deeply it is nested.
 *
 * Plain objects and arrays are entered, parents before their children, and the object itself is not
 * visited. An object held by two keys is entered at both places. An object that is part of a loop,
 * or on a way longer than 500 levels, is entered only once, at its shortest path unless a shared
 * object on that path is met earlier; elsewhere it is visited as a value. Nothing below 500 levels
 * is visited. A class instance given as `object` is read by its own properties; one nested inside is
 * a value and is not entered.
 *
 * @example
 * const paths: string[] = [];
 * walkObject({ object: { a: [1] }, visit: (_value, path) => paths.push(path.join(".")) });
 * // paths is ["a", "a.0"]
 *
 * @see {@link findPath}
 * @see {@link mapValuesDeep}
 */
export function walkObject({ object, visit }: WalkObjectArgumentsType): void {
    walkValues(object, (value, path) => {
        visit(value, path);

        return false;
    });
}
