/** A promise with the functions that settle it. */
export type DeferredType<Value> = {
    promise: Promise<Value>;
    resolve: (value: Value | PromiseLike<Value>) => void;
    reject: (reason: unknown) => void;
};

/** Creates a promise that settles from outside. */
export function createDeferred<Value>(): DeferredType<Value> {
    let resolve!: DeferredType<Value>["resolve"];
    let reject!: DeferredType<Value>["reject"];
    const promise = new Promise<Value>((onResolve, onReject) => {
        resolve = onResolve;
        reject = onReject;
    });

    return { promise, resolve, reject };
}
