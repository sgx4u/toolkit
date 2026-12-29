/**
 * Throws when a count is not a whole number of at least 1, or `Infinity`.
 *
 * @throws {@link RangeError} When it is not.
 */
export function assertCount({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: number;
}): void {
    if (value === Number.POSITIVE_INFINITY) return;
    if (Number.isInteger(value) && value >= 1) return;

    throw new RangeError(
        `${functionName}: ${name} must be a positive integer or Infinity, received ${value}`,
    );
}

/**
 * Throws when a value is not a whole number of at least 1.
 *
 * @throws {@link RangeError} When it is not.
 */
export function assertPositiveInteger({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: number;
}): void {
    if (Number.isInteger(value) && value >= 1) return;

    throw new RangeError(
        `${functionName}: ${name} must be a positive integer, received ${value}`,
    );
}

/**
 * Throws when a value is not a whole number of at least 0.
 *
 * @throws {@link RangeError} When it is not.
 */
export function assertNonNegativeInteger({
    functionName,
    name,
    value,
}: {
    functionName: string;
    name: string;
    value: number;
}): void {
    if (Number.isInteger(value) && value >= 0) return;

    throw new RangeError(
        `${functionName}: ${name} must be a non-negative integer, received ${value}`,
    );
}

/**
 * Throws when a minimum score is `NaN`, which no score would reach.
 *
 * @throws {@link RangeError} When it is.
 */
export function assertMinimumScore(functionName: string, value: number): void {
    if (!Number.isNaN(value)) return;

    throw new RangeError(
        `${functionName}: minimumScore must be a number, received ${value}`,
    );
}

/**
 * Throws when a weight is below 0 or not finite, when the weights do not sum
 * above 0, or when there is not one weight for each entry.
 *
 * @returns The sum of the weights.
 * @throws {@link RangeError} In those cases.
 */
export function assertWeights({
    functionName,
    weights,
    length,
}: {
    functionName: string;
    weights: readonly number[];
    length: number;
}): number {
    if (weights.length !== length) {
        throw new RangeError(
            `${functionName}: weights must be a list of ${length} numbers, received ${weights.length}`,
        );
    }

    let total = 0;
    for (const weight of weights) {
        if (!(weight >= 0 && weight < Number.POSITIVE_INFINITY)) {
            throw new RangeError(
                `${functionName}: weights must be finite numbers of at least 0, received ${weight}`,
            );
        }

        total += weight;
    }

    if (total > 0) return total;

    throw new RangeError(
        `${functionName}: weights must sum above 0, received ${total}`,
    );
}
