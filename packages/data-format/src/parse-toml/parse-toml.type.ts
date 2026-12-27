/** A value `parseToml` reads. Dates and times are text. */
export type TomlValueType =
    string | number | boolean | TomlValueType[] | TomlTableType;

/** A table: keys and their values. */
export type TomlTableType = { [key: string]: TomlValueType };

/** What `parseToml` returns. */
export type ParseTomlResultType =
    | {
          /** The text was read. */
          success: true;
          /** Its root table; `{}` for a text with no content. */
          value: TomlTableType;
      }
    | {
          /** The text was refused. */
          success: false;
          /** Why it was refused. */
          reason: string;
          /**
           * The line of what is wrong, from 1. A repeated key or table gives
           * its second line. A text that ends between the items of a `[` or
           * `{`, or inside a multi-line string, gives the line where that
           * opens. Anything else, such as a text cut off inside a key, a
           * value or an escape, gives the line where the reading stops.
           */
          line: number;
      };
