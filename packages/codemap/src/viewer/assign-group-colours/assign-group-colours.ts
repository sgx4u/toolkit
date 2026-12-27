import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/** The group colours, in a fixed order. */
export const GROUP_COLOURS: readonly string[] = [
    "#6cb6ff",
    "#f4a259",
    "#7ed491",
    "#e58bc7",
    "#e8d26a",
    "#a99bf5",
    "#5fd0c5",
    "#f28b82",
    "#b5c66b",
    "#c9a38a",
];

/** Gives every group of the map a colour, the same one in every layer. */
export function assignGroupColours(
    layers: ReadonlyArray<readonly string[]>,
): Map<string, string> {
    const neighbours = new Map<string, Set<string>>();
    for (const layer of layers) {
        const groups = new Set(layer);
        for (const group of groups) {
            const known = neighbours.get(group) ?? new Set();
            neighbours.set(group, new Set([...known, ...groups]));
        }
    }

    const colours = new Map<string, string>();
    const sorted = [...neighbours].sort(([left], [right]) =>
        compareCodeUnits(left, right),
    );

    for (const [index, [group, near]] of sorted.entries()) {
        const taken = [...near].map((other) => colours.get(other));
        // Each group starts at its own place in the list, so all colours are used.
        const start = index % GROUP_COLOURS.length;
        const [colour = ""] = [
            ...GROUP_COLOURS.slice(start),
            ...GROUP_COLOURS.slice(0, start),
        ]
            .map((name) => ({
                name,
                count: taken.filter((other) => other === name).length,
            }))
            .sort((left, right) => left.count - right.count)
            .map(({ name }) => name);
        colours.set(group, colour);
    }

    return colours;
}
