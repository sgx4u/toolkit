/** The ports that are allowed when the caller names none. */
export const defaultPorts: readonly number[] = [80, 443];

/** Throws a `RangeError` for a port that no connection can have. */
export function assertPorts(
    functionName: string,
    ports: readonly number[],
): void {
    for (const port of ports) {
        if (!(Number.isInteger(port) && port >= 1 && port <= 65_535)) {
            throw new RangeError(
                `${functionName}: allowedPorts must be ports from 1 to 65535, received ${port}`,
            );
        }
    }
}
