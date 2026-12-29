/** What a piece of code is. `plain` is everything that has no colour. */
export type CodeTokenKindType =
    | "plain"
    | "comment"
    | "string"
    | "regex"
    | "number"
    | "constant"
    | "keyword"
    | "function"
    | "type"
    | "property"
    | "variable"
    | "operator"
    | "tag"
    | "attribute"
    | "annotation"
    | "meta"
    | "inserted"
    | "deleted";

/** One piece of a line of code. */
export type CodeTokenType = {
    type: CodeTokenKindType;
    /** The characters as they are in the code, not escaped. */
    text: string;
};

/** The languages with colours, by their names and common short forms. */
export type CodeLanguageType =
    | "javascript"
    | "js"
    | "mjs"
    | "cjs"
    | "jsx"
    | "typescript"
    | "ts"
    | "mts"
    | "cts"
    | "tsx"
    | "json"
    | "jsonc"
    | "json5"
    | "html"
    | "htm"
    | "xml"
    | "svg"
    | "css"
    | "scss"
    | "python"
    | "py"
    | "bash"
    | "sh"
    | "shell"
    | "zsh"
    | "sql"
    | "yaml"
    | "yml"
    | "java"
    | "c"
    | "h"
    | "cpp"
    | "c++"
    | "cc"
    | "hpp"
    | "csharp"
    | "c#"
    | "cs"
    | "go"
    | "golang"
    | "rust"
    | "rs"
    | "php"
    | "ruby"
    | "rb"
    | "swift"
    | "kotlin"
    | "kt"
    | "kts"
    | "dart"
    | "scala"
    | "sc"
    | "powershell"
    | "ps1"
    | "psm1"
    | "pwsh"
    | "ps"
    | "r"
    | "perl"
    | "pl"
    | "pm"
    | "lua"
    | "visualbasic"
    | "vb"
    | "vbnet"
    | "vba"
    | "matlab"
    | "octave"
    | "diff"
    | "patch";

/** Arguments of `tokenizeCode` and `highlightCode`. */
export type HighlightCodeArgumentsType = {
    code: string;
    /**
     * The name of the language, in any case, such as the word after the
     * fence of a Markdown code block. Code in any other language is plain.
     */
    language: CodeLanguageType | (string & {});
};
