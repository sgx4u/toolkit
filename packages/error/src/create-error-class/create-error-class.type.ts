/** The arguments of `createErrorClass`. */
export type CreateErrorClassArgumentsType<Code extends string = string> = {
    /** The `name` of every error of the class, such as `"NotFoundError"`. */
    name: string;
    /** The `code` of every error of the class, such as `"NOT_FOUND"`. */
    code: Code;
};

/** An error of a class that `createErrorClass` made. */
export type CustomErrorType<
    Details = undefined,
    Code extends string = string,
> = Error & {
    /** The code of the class. */
    readonly code: Code;
    /** What the error was given about the failure. */
    readonly details: Details;
};

/** The settings of one error of such a class. */
export type CustomErrorOptionsType<Details = undefined> = {
    /** What failed below this error. */
    cause?: unknown;
} & (undefined extends Details
    ? {
          /** Data about the failure. */
          details?: Details;
      }
    : {
          /** Data about the failure. */
          details: Details;
      });

/** A class that `createErrorClass` made. */
export type ErrorClassType<
    Details = undefined,
    Code extends string = string,
> = {
    /** Creates an error. The options are required when the details are. */
    new (
        message: string,
        ...options: undefined extends Details
            ? [options?: CustomErrorOptionsType<Details>]
            : [options: CustomErrorOptionsType<Details>]
    ): CustomErrorType<Details, Code>;
    readonly prototype: CustomErrorType<Details, Code>;
    /** Whether a value is an error with the name and code of this class. */
    is: (value: unknown) => value is CustomErrorType<Details, Code>;
};
