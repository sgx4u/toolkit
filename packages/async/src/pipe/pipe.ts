/**
 * Passes a value through functions, from the first to the last.
 *
 * Use it where a value goes through several steps, so that they read in the
 * order they happen and no step needs a name for its result. Each step is typed
 * by what the step before it returns, up to nine steps; more steps need to
 * take and return one type. With no step the value comes back as it is. A
 * promise is passed on as a promise; {@link pipeAsync} awaits it.
 *
 * @throws The error of a step.
 * @example
 * pipe(
 *     "  Ada Lovelace ",
 *     (name) => name.trim(),
 *     (name) => name.split(" "),
 *     (words) => words.length,
 * ) // 2
 */
export function pipe<A>(value: A): A;
export function pipe<A, B>(value: A, step1: (value: A) => B): B;
export function pipe<A, B, C>(
    value: A,
    step1: (value: A) => B,
    step2: (value: B) => C,
): C;
export function pipe<A, B, C, D>(
    value: A,
    step1: (value: A) => B,
    step2: (value: B) => C,
    step3: (value: C) => D,
): D;
export function pipe<A, B, C, D, E>(
    value: A,
    step1: (value: A) => B,
    step2: (value: B) => C,
    step3: (value: C) => D,
    step4: (value: D) => E,
): E;
export function pipe<A, B, C, D, E, F>(
    value: A,
    step1: (value: A) => B,
    step2: (value: B) => C,
    step3: (value: C) => D,
    step4: (value: D) => E,
    step5: (value: E) => F,
): F;
export function pipe<A, B, C, D, E, F, G>(
    value: A,
    step1: (value: A) => B,
    step2: (value: B) => C,
    step3: (value: C) => D,
    step4: (value: D) => E,
    step5: (value: E) => F,
    step6: (value: F) => G,
): G;
export function pipe<A, B, C, D, E, F, G, H>(
    value: A,
    step1: (value: A) => B,
    step2: (value: B) => C,
    step3: (value: C) => D,
    step4: (value: D) => E,
    step5: (value: E) => F,
    step6: (value: F) => G,
    step7: (value: G) => H,
): H;
export function pipe<A, B, C, D, E, F, G, H, I>(
    value: A,
    step1: (value: A) => B,
    step2: (value: B) => C,
    step3: (value: C) => D,
    step4: (value: D) => E,
    step5: (value: E) => F,
    step6: (value: F) => G,
    step7: (value: G) => H,
    step8: (value: H) => I,
): I;
export function pipe<A, B, C, D, E, F, G, H, I, J>(
    value: A,
    step1: (value: A) => B,
    step2: (value: B) => C,
    step3: (value: C) => D,
    step4: (value: D) => E,
    step5: (value: E) => F,
    step6: (value: F) => G,
    step7: (value: G) => H,
    step8: (value: H) => I,
    step9: (value: I) => J,
): J;
export function pipe<A>(value: A, ...steps: ((value: A) => A)[]): A;
export function pipe(
    value: unknown,
    ...steps: ((value: never) => unknown)[]
): unknown {
    let current = value;
    for (const step of steps) current = step(current as never);

    return current;
}
