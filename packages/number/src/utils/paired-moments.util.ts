import type { IterateeType } from "../types/iteratee.type.js";
import { resolveIteratee } from "./iteratee.util.js";

/** Running means and second moments of two values per item. */
export type PairedMomentsType = {
    meanX: number;
    meanY: number;
    sumSquaredX: number;
    sumSquaredY: number;
    sumProducts: number;
};

/**
 * Reads two numbers from each item and returns their running means and second
 * moments. Fewer than two items have no spread, so their moments are 0.
 */
export function readPairedMoments<Item>({
    array,
    x,
    y,
}: {
    array: readonly Item[];
    x: IterateeType<Item, number>;
    y: IterateeType<Item, number>;
}): PairedMomentsType {
    const readX = resolveIteratee(x);
    const readY = resolveIteratee(y);
    let meanX = 0;
    let meanY = 0;
    let sumSquaredX = 0;
    let sumSquaredY = 0;
    let sumProducts = 0;
    for (let index = 0; index < array.length; index += 1) {
        const item = array[index] as Item;
        const valueX = readX(item, index, array);
        const valueY = readY(item, index, array);
        const count = index + 1;
        const distanceX = valueX - meanX;
        const distanceY = valueY - meanY;
        meanX += distanceX / count;
        meanY += distanceY / count;
        sumSquaredX += distanceX * (valueX - meanX);
        sumSquaredY += distanceY * (valueY - meanY);
        sumProducts += distanceX * (valueY - meanY);
    }

    return {
        meanX,
        meanY,
        sumSquaredX,
        sumSquaredY,
        sumProducts,
    };
}
