/**
 * Destroys a source that has a `destroy` method, such as a Node stream.
 *
 * Its async iterator closes only after the read that is waiting has ended,
 * which a silent sender never lets happen. Other sources are left alone.
 *
 * @example
 * destroySource(request) // the Node request is closed at once
 */
export function destroySource(source: object | string): void {
    const { destroy } = source as { destroy?: unknown };
    if (typeof destroy === "function") destroy.call(source);
}
