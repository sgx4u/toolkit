/**
 * A class that can be created with `new`.
 *
 * Every concrete class fits the default, which takes any arguments without
 * checking them. An abstract class does not fit. Give the second argument to
 * check the arguments.
 *
 * @example
 * const create = (type: Constructor<Error, [string]>) => new type("failed");
 */
export type Constructor<
    Instance = object,
    // `never[]` would make `InstanceType` of the result `any`.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Arguments extends unknown[] = any[],
> = new (...args: Arguments) => Instance;
