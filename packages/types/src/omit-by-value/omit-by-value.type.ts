/**
 * Drops the properties whose value is assignable to a type.
 *
 * It drops what `PickByValue` keeps. An optional property is judged by its
 * value. A property typed `any` or `never` is always dropped. A union is
 * changed member by member.
 *
 * @example
 * type Data = OmitByValue<{ id: number; save(): void }, () => void>;
 * // { id: number }
 *
 * @see {@link PickByValue}
 */
export type OmitByValue<Shape, Value> = Shape extends unknown
    ? {
          [
              Key in keyof Shape as [Required<Shape>[Key]] extends [Value]
                  ? never
                  : Key
          ]: Shape[Key];
      }
    : never;
