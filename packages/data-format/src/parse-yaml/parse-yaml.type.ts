import type { YamlValueType } from "../types/yaml-value.type.js";

/** The arguments of `parseYaml`. */
export type ParseYamlArgumentsType = {
    /** The YAML text. */
    text: string;
    /**
     * Whether a `<<` key merges the map, or the list of maps, it points to,
     * as Docker Compose and GitLab do. A written key wins over a merged one,
     * and an earlier map of a list wins over a later one. This is a habit of
     * YAML 1.1; in YAML 1.2 `<<` is an ordinary key.
     *
     * @defaultValue false
     */
    hasMergeKeys?: boolean;
};

/** What `parseYaml` returns. */
export type ParseYamlResultType =
    | {
          /** The text was read. */
          success: true;
          /** Its value; `null` for a text with no content. */
          value: YamlValueType;
      }
    | {
          /** The text was refused. */
          success: false;
          /** Why it was refused. */
          reason: string;
          /**
           * The line of what is wrong, from 1. It is the line of a refused or
           * repeated key, also when what a `<<` key holds is refused; the
           * line of a tag its value does not fit; and the line of a directive
           * with no `---`.
           *
           * For a quote, `[` or `{` still open at the end of the text or at a
           * document mark, it is the line where that mark opens. A line that
           * is not indented enough inside one, or a missing `,`, `]` or `}`,
           * gives the line where the reading stops, and `reason` then names
           * the opening line when it is an earlier one. Other text after a
           * missing closing mark may stop the reading with its own reason and
           * line.
           */
          line: number;
      };
