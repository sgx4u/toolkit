/**
 * Keeps the properties whose value is assignable to a type.
 *
 * An optional property is judged by its value, so `name?: string` counts as a
 * string. A property that holds `string | number` does not count as a string.
 * A property typed `any` or `never` is always kept. A union is changed member
 * by member.
 *
 * @example
 * type Flags = PickByValue<{ isOpen: boolean; isNew?: boolean; id: number }, boolean>;
 * // { isOpen: boolean; isNew?: boolean }
 *
 * @see {@link OmitByValue}
 * @see {@link KeysOfType}
 */
export type PickByValue<Shape, Value> = Shape extends unknown
    ? {
          [
              Key in keyof Shape as [Required<Shape>[Key]] extends [Value]
                  ? Key
                  : never
          ]: Shape[Key];
      }
    : never;
