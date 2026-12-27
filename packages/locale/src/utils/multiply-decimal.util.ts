import { multiplyPrecise } from "@sgx4u/number";

/**
 * Multiplies two numbers as the decimals they are written as, so that
 * `0.29 * 100` is `29` and rounding sees the digits the caller gave. Zero
 * keeps its sign, and a result too large for a number is infinite.
 */
export function multiplyDecimal(value: number, factor: number): number {
    const product = value * factor;

    return product === 0
        ? product
        : (multiplyPrecise({ first: value, second: factor }) ?? product);
}
