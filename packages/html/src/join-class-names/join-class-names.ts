import type { ClassNameValueType } from "./join-class-names.type.js";

/**
 * Joins the class names that are on into the text of a `class` attribute.
 *
 * A text is a class name, a list is read item by item, and a key of an object
 * is a class name when its value is truthy. `false`, `null`, `undefined`, `0`
 * and `""` are left out, so `isOpen && "open"` and `count && "filled"` work.
 * The names stay in order and a repeated one stays, because the order of a
 * `class` attribute changes nothing. Two Tailwind classes that set the same
 * property are both kept. Nothing throws.
 *
 * @example
 * joinClassNames("button", { active: true, disabled: false }) // "button active"
 * joinClassNames("a", false, ["b", { c: 1 }]) // "a b c"
 */
export function joinClassNames(...values: ClassNameValueType[]): string {
    return joinNames(values);
}

/** Joins the names of every value of a list. */
function joinNames(values: readonly ClassNameValueType[]): string {
    return values
        .map(readNames)
        .filter((names) => names !== "")
        .join(" ");
}

/** The names that one value turns on, joined by spaces. */
function readNames(value: ClassNameValueType): string {
    if (!value || value === true) return "";
    if (typeof value !== "object") return String(value);
    if (Array.isArray(value)) return joinNames(value as ClassNameValueType[]);

    return Object.entries(value)
        .filter(([name, isOn]) => isOn && name !== "")
        .map(([name]) => name)
        .join(" ");
}
