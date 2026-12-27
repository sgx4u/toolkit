import type { ParseYamlResultType } from "../parse-yaml/parse-yaml.type.js";
import type { YamlValueType } from "../types/yaml-value.type.js";

/** What `parseYamlDocuments` returns. */
export type ParseYamlDocumentsResultType =
    | {
          /** The text was read. */
          success: true;
          /** One value for each document, in order. */
          value: YamlValueType[];
      }
    | Extract<ParseYamlResultType, { success: false }>;
