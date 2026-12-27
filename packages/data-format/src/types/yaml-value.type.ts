/** A value that a YAML text reads as. Numbers may be `Infinity` or `NaN`. */
export type YamlValueType =
    | string
    | number
    | boolean
    | null
    | YamlValueType[]
    | { [key: string]: YamlValueType };
