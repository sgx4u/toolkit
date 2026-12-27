/**
 * The weighted sum of `value` modulo `modulus`, as the country tax and
 * identity rules use it.
 *
 * Each character counts as its index in `alphabet`, which is the digits and
 * `A`–`Z` by default. The weights repeat when `value` is longer. `reverse`
 * gives the first weight to the last character.
 *
 * @returns A number from 0 to `modulus - 1`, also when a weight is negative.
 * @example
 * weightedSum("123456782", { weights: [1, 4, 3, 7, 5, 8, 6, 9, 10], modulus: 11 }) // 0
 */
export function weightedSum(
    value: string,
    {
        weights,
        modulus,
        alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",
        reverse = false,
    }: {
        weights: readonly number[];
        modulus: number;
        alphabet?: string;
        reverse?: boolean;
    },
): number {
    let sum = 0;
    for (let index = 0; index < value.length; index += 1) {
        const position = reverse ? value.length - 1 - index : index;
        sum +=
            alphabet.indexOf(value.charAt(position)) *
            weights[index % weights.length]!;
    }

    return ((sum % modulus) + modulus) % modulus;
}
