import { earthRadius } from "../constants/earth.constants.js";
import type { CoordinateType, DistanceUnitType } from "../types/geo.type.js";
import { readCoordinate } from "./assert.util.js";
import { getAngle } from "./sphere.util.js";
import { fromMeters } from "./unit.util.js";

/** Reads the checked coordinate of every item. */
export function readItems<Item>(
    items: readonly Item[],
    {
        functionName,
        getCoordinate,
    }: {
        functionName: string;
        getCoordinate: (item: Item) => CoordinateType;
    },
): { item: Item; coordinate: CoordinateType }[] {
    return items.map((item, index) => ({
        item,
        coordinate: readCoordinate(getCoordinate(item), {
            functionName,
            argument: `items[${index}]`,
        }),
    }));
}

/** Pairs every item with its great-circle distance from a checked place. */
export function measureItems<Item>(
    items: readonly Item[],
    {
        functionName,
        from,
        getCoordinate,
        unit,
    }: {
        functionName: string;
        from: CoordinateType;
        getCoordinate: (item: Item) => CoordinateType;
        unit: DistanceUnitType;
    },
): { item: Item; distance: number }[] {
    return readItems(items, { functionName, getCoordinate }).map(
        ({ item, coordinate }) => ({
            item,
            distance: fromMeters(
                getAngle(from, coordinate) * earthRadius,
                unit,
            ),
        }),
    );
}
