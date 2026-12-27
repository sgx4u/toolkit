/**
 * The largest number above `from` and up to `limit` that `fits`, or `from`
 * when `from + 1` does not. The step doubles until a try fails and then
 * halves, so a long input is not counted again for every piece of it.
 */
export function findLastFit(
    from: number,
    limit: number,
    fits: (candidate: number) => boolean,
): number {
    let fitting = from;
    let step = 1;
    while (fitting + step <= limit && fits(fitting + step)) {
        fitting += step;
        step *= 2;
    }
    while (step > 1) {
        step /= 2;
        if (fitting + step <= limit && fits(fitting + step)) fitting += step;
    }

    return fitting;
}
