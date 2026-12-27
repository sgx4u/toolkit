/**
 * What `joinClassNames` takes: a class name, a condition that may be off, a
 * list of such values, or an object whose keys are the class names and whose
 * values say whether each is on.
 */
export type ClassNameValueType =
    | string
    | number
    | bigint
    | boolean
    | null
    | undefined
    | readonly ClassNameValueType[]
    | { readonly [className: string]: unknown };
