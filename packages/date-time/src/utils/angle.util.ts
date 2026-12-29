/** An angle in degrees, converted to radians. */
export function radians(degreesValue: number): number {
    return (degreesValue * Math.PI) / 180;
}

/** An angle in radians, converted to degrees. */
export function degrees(radiansValue: number): number {
    return (radiansValue * 180) / Math.PI;
}

/** An angle wrapped into 0 through 360. */
export function wrap360(degreesValue: number): number {
    const wrapped = degreesValue % 360;

    return wrapped < 0 ? wrapped + 360 : wrapped;
}
