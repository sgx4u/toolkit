import { describeValue } from "../utils/describe.util.js";

/**
 * Throws on a value that should be impossible, so that a `switch` that misses
 * a case does not compile.
 *
 * The argument has the type `never`: TypeScript accepts the call only when
 * every case is handled. It throws at run time for data that does not have its
 * declared type, with a message that shows the value.
 *
 * @throws {Error} Always, with `message`, or `Unexpected value: <value>`.
 *
 * @example
 * type Shape = "circle" | "square";
 * function countCorners(shape: Shape): number {
 *     switch (shape) {
 *         case "circle":
 *             return 0;
 *         case "square":
 *             return 4;
 *         default:
 *             return assertNever(shape);
 *     }
 * }
 * countCorners("square") // 4
 *
 * @see {@link invariant}
 */
export function assertNever(value: never, message?: string): never {
    throw new Error(message ?? `Unexpected value: ${describeValue(value)}`);
}
