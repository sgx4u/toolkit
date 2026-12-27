/**
 * Passes a value through functions that may be async, from the first to the
 * last, and awaits each one.
 *
 * The value may be a promise, and a step may return a value or a promise; the
 * next step gets what it resolves with. Each step is typed by the step before
 * it, up to nine steps; more steps need to take and return one type. The first
 * step that throws or rejects ends the chain.
 *
 * @throws As a rejection, the error of the value or of a step.
 * @example
 * await pipeAsync(
 *     "7",
 *     async (id) => ({ id: Number(id) }),
 *     (user) => user.id + 1,
 * ) // 8
 * @see {@link pipe} Runs steps that are not async, and returns at once.
 */
export function pipeAsync<A>(value: A | PromiseLike<A>): Promise<A>;
export function pipeAsync<A, B>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
): Promise<B>;
export function pipeAsync<A, B, C>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
    step2: (value: B) => C | PromiseLike<C>,
): Promise<C>;
export function pipeAsync<A, B, C, D>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
    step2: (value: B) => C | PromiseLike<C>,
    step3: (value: C) => D | PromiseLike<D>,
): Promise<D>;
export function pipeAsync<A, B, C, D, E>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
    step2: (value: B) => C | PromiseLike<C>,
    step3: (value: C) => D | PromiseLike<D>,
    step4: (value: D) => E | PromiseLike<E>,
): Promise<E>;
export function pipeAsync<A, B, C, D, E, F>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
    step2: (value: B) => C | PromiseLike<C>,
    step3: (value: C) => D | PromiseLike<D>,
    step4: (value: D) => E | PromiseLike<E>,
    step5: (value: E) => F | PromiseLike<F>,
): Promise<F>;
export function pipeAsync<A, B, C, D, E, F, G>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
    step2: (value: B) => C | PromiseLike<C>,
    step3: (value: C) => D | PromiseLike<D>,
    step4: (value: D) => E | PromiseLike<E>,
    step5: (value: E) => F | PromiseLike<F>,
    step6: (value: F) => G | PromiseLike<G>,
): Promise<G>;
export function pipeAsync<A, B, C, D, E, F, G, H>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
    step2: (value: B) => C | PromiseLike<C>,
    step3: (value: C) => D | PromiseLike<D>,
    step4: (value: D) => E | PromiseLike<E>,
    step5: (value: E) => F | PromiseLike<F>,
    step6: (value: F) => G | PromiseLike<G>,
    step7: (value: G) => H | PromiseLike<H>,
): Promise<H>;
export function pipeAsync<A, B, C, D, E, F, G, H, I>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
    step2: (value: B) => C | PromiseLike<C>,
    step3: (value: C) => D | PromiseLike<D>,
    step4: (value: D) => E | PromiseLike<E>,
    step5: (value: E) => F | PromiseLike<F>,
    step6: (value: F) => G | PromiseLike<G>,
    step7: (value: G) => H | PromiseLike<H>,
    step8: (value: H) => I | PromiseLike<I>,
): Promise<I>;
export function pipeAsync<A, B, C, D, E, F, G, H, I, J>(
    value: A | PromiseLike<A>,
    step1: (value: A) => B | PromiseLike<B>,
    step2: (value: B) => C | PromiseLike<C>,
    step3: (value: C) => D | PromiseLike<D>,
    step4: (value: D) => E | PromiseLike<E>,
    step5: (value: E) => F | PromiseLike<F>,
    step6: (value: F) => G | PromiseLike<G>,
    step7: (value: G) => H | PromiseLike<H>,
    step8: (value: H) => I | PromiseLike<I>,
    step9: (value: I) => J | PromiseLike<J>,
): Promise<J>;
export function pipeAsync<A>(
    value: A | PromiseLike<A>,
    ...steps: ((value: A) => A | PromiseLike<A>)[]
): Promise<A>;
export async function pipeAsync(
    value: unknown,
    ...steps: ((value: never) => unknown)[]
): Promise<unknown> {
    let current = await value;
    for (const step of steps) current = await step(current as never);

    return current;
}
