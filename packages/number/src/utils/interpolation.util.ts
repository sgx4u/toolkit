/** The value `amount` of the way from `start` to `end`. */
export function blend(start: number, end: number, amount: number): number {
    return amount === 1 ? end : start + (end - start) * amount;
}
