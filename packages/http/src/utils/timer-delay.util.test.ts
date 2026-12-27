import { expect, it } from "vitest";
import { toTimerDelay } from "./timer-delay.util.js";

it.each([
    [1000, 1000],
    [2_147_483_647, 2_147_483_647],
    [2_147_483_648, 2_147_483_647],
    [Number.POSITIVE_INFINITY, 2_147_483_647],
])("turns %s into a delay of %s", (milliseconds, expected) => {
    expect(toTimerDelay(milliseconds)).toBe(expected);
});
