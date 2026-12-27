import { copyLevels } from "../utils/copy-levels.util.js";
import { emptyLike } from "../utils/empty-like.util.js";
import { defineKey } from "../utils/safe-key.util.js";

const removedKeys: ReadonlySet<string> = /* @__PURE__ */ new Set([
    "__proto__",
    "constructor",
    "prototype",
]);

/**
 * Copies untrusted data, such as parsed JSON, without the keys that can reach a prototype.
 *
 * `__proto__`, `constructor` and `prototype` are removed from every plain object, also inside
 * arrays. Anything below 500 levels becomes `undefined`. Other values are taken by reference,
 * so a class instance, also one given as `value`, is returned with its keys.
 *
 * @example
 * sanitizeObject(JSON.parse('{"a":1,"__proto__":{"admin":true}}'));
 * // { a: 1 }
 */
export function sanitizeObject<Value>(value: Value): Value {
    return copyLevels({
        root: value,
        toEmpty: emptyLike,
        fill: (node, target, copy) => {
            for (const [key, child] of Object.entries(node)) {
                if (!removedKeys.has(key)) defineKey(target, key, copy(child));
            }
        },
        toBelow: () => undefined,
    }) as Value;
}
