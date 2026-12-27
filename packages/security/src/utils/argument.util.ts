import type { CryptoDataType } from "../types/crypto.type.js";
import { toBytes } from "./bytes.util.js";

/** The arguments of `assertWholeNumber`. */
type AssertWholeNumberArgumentsType = {
    functionName: string;
    name: string;
    value: number;
    minimum: number;
    maximum: number;
};

/**
 * Rejects a number that is not a whole number in the given range.
 *
 * @throws {RangeError} When it is not.
 */
export function assertWholeNumber({
    functionName,
    name,
    value,
    minimum,
    maximum,
}: AssertWholeNumberArgumentsType): void {
    if (Number.isInteger(value) && value >= minimum && value <= maximum) return;

    throw new RangeError(
        `${functionName}: ${name} must be a whole number from ${minimum} to ${maximum}, received ${value}`,
    );
}

/**
 * Gives a moment in milliseconds, the current time when none is given.
 *
 * @throws {RangeError} When the moment is invalid or before 1970.
 */
export function getTimeInMilliseconds(
    functionName: string,
    now: Date | number = Date.now(),
): number {
    const time = typeof now === "number" ? now : now.getTime();
    if (Number.isFinite(time) && time >= 0) return time;

    throw new RangeError(
        `${functionName}: now must be a valid moment from 1970 on, received ${time}`,
    );
}

/**
 * Gives a moment in whole seconds since 1970, the current time when none is
 * given.
 *
 * @throws {RangeError} When the moment is invalid or before 1970.
 */
export function getTimeInSeconds(
    functionName: string,
    now?: Date | number,
): number {
    return Math.floor(getTimeInMilliseconds(functionName, now) / 1000);
}

/** The arguments of `getSecretBytes`. */
type GetSecretBytesArgumentsType = {
    functionName: string;
    name: string;
    secret: CryptoDataType;
    minimumBytes: number;
};

/**
 * Gives the bytes of a secret that is long enough.
 *
 * The error says how long the secret is, never what it holds.
 *
 * @throws {RangeError} When the secret is shorter than `minimumBytes`.
 */
export function getSecretBytes({
    functionName,
    name,
    secret,
    minimumBytes,
}: GetSecretBytesArgumentsType): Uint8Array<ArrayBuffer> {
    const bytes = toBytes(secret, functionName, name);
    if (bytes.length >= minimumBytes) return bytes;

    throw new RangeError(
        `${functionName}: ${name} must be at least ${minimumBytes} bytes, received ${bytes.length}`,
    );
}
