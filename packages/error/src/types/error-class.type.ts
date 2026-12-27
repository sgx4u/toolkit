/** An error class, such as `TypeError` or one of your own. */
export type ErrorConstructorType = abstract new (
    ...arguments_: never[]
) => Error;
