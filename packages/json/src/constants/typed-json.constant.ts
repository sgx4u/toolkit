/** The one key of the text that `serializeTypedJson` writes. */
export const typedJsonKey = "typedJson";

/** The most digits of a `BigInt`, because reading one takes more than linear time. */
export const maximumBigIntDigits = 10_000;

/** The longest source of a `RegExp`. */
export const maximumPatternLength = 10_000;

/** The constructor of a typed array that is kept. */
export type TypedArrayConstructorType =
    | Int8ArrayConstructor
    | Uint8ArrayConstructor
    | Uint8ClampedArrayConstructor
    | Int16ArrayConstructor
    | Uint16ArrayConstructor
    | Int32ArrayConstructor
    | Uint32ArrayConstructor
    | Float32ArrayConstructor
    | Float64ArrayConstructor
    | BigInt64ArrayConstructor
    | BigUint64ArrayConstructor;

/** The typed arrays that are kept, by name. */
export const typedArrays: Readonly<Record<string, TypedArrayConstructorType>> =
    {
        Int8Array: Int8Array,
        Uint8Array: Uint8Array,
        Uint8ClampedArray: Uint8ClampedArray,
        Int16Array: Int16Array,
        Uint16Array: Uint16Array,
        Int32Array: Int32Array,
        Uint32Array: Uint32Array,
        Float32Array: Float32Array,
        Float64Array: Float64Array,
        BigInt64Array: BigInt64Array,
        BigUint64Array: BigUint64Array,
    };
