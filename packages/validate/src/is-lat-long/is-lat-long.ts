/**
 * Reports whether the text is a `latitude, longitude` pair.
 *
 * Spaces around the comma are optional. Latitude is from -90 through 90
 * and longitude is from -180 through 180, including the endpoints. A
 * number may be a decimal. A leading `+` is accepted. Empty text gives
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isLatLong("12.5, 77.5") // true
 * isLatLong("91, 0") // false
 * isLatLong("+12.5,-77.5") // true
 * @see {@link isNumericString} Checks one ASCII number.
 */
export function isLatLong(text: string): boolean {
    const pair = /^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/.exec(text);

    return (
        pair !== null &&
        Math.abs(Number(pair[1])) <= 90 &&
        Math.abs(Number(pair[2])) <= 180
    );
}
