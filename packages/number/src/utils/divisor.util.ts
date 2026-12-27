/** The greatest common divisor of two integers that are not negative. */
export function findDivisor(first: number, second: number): number {
    let dividend = first;
    let divisor = second;
    while (divisor !== 0) {
        [dividend, divisor] = [divisor, dividend % divisor];
    }

    return dividend;
}
