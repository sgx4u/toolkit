import type { ParseYamlArgumentsType } from "../parse-yaml/parse-yaml.type.js";
import { readTextArguments } from "../utils/arguments.util.js";
import { readYaml } from "../utils/yaml-reader.util.js";
import type { ParseYamlDocumentsResultType } from "./parse-yaml-documents.type.js";

/**
 * Reads every document of a YAML text, such as a file of Kubernetes manifests.
 *
 * Documents are separated by `---` lines. Each is read as `parseYaml` reads
 * one, and an anchor holds only inside its document. A text with no content
 * gives an empty list, and a `---` with nothing after it is a `null`
 * document. When one document is refused, the whole text is. Nothing throws.
 *
 * The call takes the bare text or one arguments object.
 *
 * @example
 * parseYamlDocuments("kind: Service\n---\nkind: Deployment");
 * // { success: true, value: [{ kind: "Service" }, { kind: "Deployment" }] }
 * parseYamlDocuments("");
 * // { success: true, value: [] }
 * @see {@link parseYaml} Reads a text of one document.
 */
export function parseYamlDocuments(
    input: string | ParseYamlArgumentsType,
): ParseYamlDocumentsResultType {
    const { text, hasMergeKeys = false } =
        readTextArguments<ParseYamlArgumentsType>(input);

    return readYaml({ text, hasMergeKeys, isSingle: false });
}
