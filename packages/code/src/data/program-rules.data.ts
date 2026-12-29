/** One way to write a string in a language. */
export type StringRuleType = {
    open: string;
    /** `open` when left out. */
    close?: string;
    /** Goes past the end of the line. */
    multiline?: boolean;
    /** A `\` is an ordinary character. */
    raw?: boolean;
    /** The closing mark written twice is a character of the string. */
    doubled?: boolean;
    /** What starts code inside the string. `$` starts a variable. */
    interpolation?: "${" | "{" | "$";
};

/** How a language is written, for the scanner of programs. */
export type ProgramRulesType = {
    /** Words, here and below, are separated by one space. */
    keywords: string[];
    /** Keywords only when another word follows, such as `type` or `from`. */
    softKeywords?: string;
    constants?: string;
    types?: string;
    ignoreCase?: boolean;
    lineComments: string[];
    /** Has `/* … *\/` comments. */
    blockComments?: boolean;
    nestedComments?: boolean;
    strings: StringRuleType[];
    /** Letters that may stand before a quote: `f` interpolates, `r` is raw. */
    stringPrefixes?: string;
    /** Has regular expressions between `/`. */
    regex?: boolean;
    jsx?: boolean;
    /** `name:` after `{`, `,` or `;` is the name of a field. */
    fields?: boolean;
    /** `$name` is a variable. */
    variables?: boolean;
    /** `@name` is an annotation. */
    annotations?: boolean;
    /** `#[…]` is an attribute. */
    hashAttributes?: boolean;
    /** `#name` at the start of a line is a directive. */
    directives?: boolean;
    /** `'a` is a lifetime unless a `'` closes it, and `name!` is a macro. */
    rust?: boolean;
    /** Has types such as `int64`, `u8` or `size_t`. */
    sizedTypes?: boolean;
    /** Capital letters say nothing about what a name is. */
    plainNames?: boolean;
    /** Primitive type names are also used as ordinary names. */
    typesNeedPosition?: boolean;
};

const doubleQuoted: StringRuleType = { open: '"' };
const singleQuoted: StringRuleType = { open: "'" };

/** The keywords that languages with the syntax of C share. */
const coreKeywords =
    "break case const continue default do else enum for if return static switch while";
/** The keywords that languages with classes add. */
const classKeywords = "catch class new private protected public this throw try";
const javascriptKeywords =
    "async await debugger delete export extends finally function import in instanceof let super typeof var void with yield";

/** A language that `scanProgram` reads. */
export type ProgramNameType =
    | "javascript"
    | "tsx"
    | "typescript"
    | "json"
    | "python"
    | "sql"
    | "java"
    | "c"
    | "cpp"
    | "csharp"
    | "go"
    | "rust"
    | "php";

/**
 * Makes the rules of each language. They are functions so that a bundler can
 * leave them out, and so that only the languages in use are built.
 */
export const programRules: Record<ProgramNameType, () => ProgramRulesType> = {
    javascript: createJavascriptRules,
    tsx: createTsxRules,
    typescript: createTypescriptRules,
    json: createJsonRules,
    python: createPythonRules,
    sql: createSqlRules,
    java: createJavaRules,
    c: createCRules,
    cpp: createCppRules,
    csharp: createCsharpRules,
    go: createGoRules,
    rust: createRustRules,
    php: createPhpRules,
};

/** The rules of JavaScript, with JSX. */
function createJavascriptRules(): ProgramRulesType {
    return {
        keywords: [coreKeywords, classKeywords, javascriptKeywords],
        softKeywords: "as from get of set using",
        constants: "true false null undefined NaN Infinity",
        lineComments: ["//"],
        blockComments: true,
        strings: [
            doubleQuoted,
            singleQuoted,
            { open: "`", multiline: true, interpolation: "${" },
        ],
        regex: true,
        jsx: true,
        fields: true,
        annotations: true,
    };
}

/** The rules of TypeScript with JSX. */
function createTsxRules(): ProgramRulesType {
    return {
        ...createJavascriptRules(),
        keywords: [
            coreKeywords,
            classKeywords,
            javascriptKeywords,
            "implements interface",
        ],
        softKeywords:
            "abstract accessor as asserts declare from get global infer is keyof module namespace of out override readonly satisfies set type unique using",
        types: "any bigint boolean never number object string symbol unknown",
        typesNeedPosition: true,
    };
}

/** The rules of TypeScript. */
function createTypescriptRules(): ProgramRulesType {
    return { ...createTsxRules(), jsx: false };
}

/** The rules of JSON, with comments. */
function createJsonRules(): ProgramRulesType {
    return {
        keywords: [],
        constants: "true false null",
        lineComments: ["//"],
        blockComments: true,
        strings: [doubleQuoted, singleQuoted],
        fields: true,
    };
}

/** The rules of Python. */
function createPythonRules(): ProgramRulesType {
    return {
        keywords: [
            "and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield",
        ],
        softKeywords: "case match type",
        constants: "True False None Ellipsis NotImplemented self cls",
        types: "bool bytearray bytes complex dict float frozenset int list object set str tuple",
        lineComments: ["#"],
        strings: [
            { open: '"""', multiline: true },
            { open: "'''", multiline: true },
            doubleQuoted,
            singleQuoted,
        ],
        stringPrefixes: "b br f fr r rb rf t tr rt u",
        annotations: true,
    };
}

/** The rules of SQL. */
function createSqlRules(): ProgramRulesType {
    return {
        keywords: [
            "add all alter and any as asc begin between by cascade case check column commit conflict constraint create cross current_date current_timestamp cursor database declare default delete desc distinct do drop else end except execute exists explain fetch foreign from full function grant group having if ilike in index inner insert intersect into is join key left like limit materialized not nothing offset on or order outer over partition primary procedure recursive references replace returning returns revoke right rollback row rows schema select sequence set table temporary then to transaction trigger truncate union unique update using values view when where window with",
        ],
        constants: "true false null unknown",
        types: "bigint blob boolean bytea char date datetime decimal double float int integer interval json jsonb numeric real serial smallint text time timestamp timestamptz tinyint uuid varchar",
        ignoreCase: true,
        lineComments: ["--"],
        blockComments: true,
        strings: [
            { open: "'", multiline: true, raw: true, doubled: true },
            { open: '"', raw: true, doubled: true },
            { open: "`", raw: true },
        ],
        variables: true,
        plainNames: true,
    };
}

/** The rules of Java. */
function createJavaRules(): ProgramRulesType {
    return {
        keywords: [
            coreKeywords,
            classKeywords,
            "abstract assert extends final finally implements import instanceof interface native package super synchronized throws transient volatile",
        ],
        softKeywords: "permits record sealed var when yield",
        constants: "true false null",
        types: "boolean byte char double float int long short void",
        lineComments: ["//"],
        blockComments: true,
        strings: [{ open: '"""', multiline: true }, doubleQuoted, singleQuoted],
        annotations: true,
    };
}

const cKeywords =
    "alignas alignof auto constexpr extern goto inline register restrict sizeof static_assert struct thread_local typedef typeof union volatile";
const cTypes = "bool char double float int long short signed unsigned void";

/** The rules of C. */
function createCRules(): ProgramRulesType {
    return {
        keywords: [coreKeywords, cKeywords],
        constants: "true false NULL nullptr",
        types: cTypes,
        sizedTypes: true,
        lineComments: ["//"],
        blockComments: true,
        strings: [doubleQuoted, singleQuoted],
        stringPrefixes: "l u u8",
        directives: true,
    };
}

/** The rules of C++. */
function createCppRules(): ProgramRulesType {
    return {
        ...createCRules(),
        keywords: [
            coreKeywords,
            cKeywords,
            classKeywords,
            "and co_await co_return co_yield concept const_cast consteval constinit decltype delete dynamic_cast explicit export friend mutable namespace noexcept not operator or reinterpret_cast requires static_cast template typeid typename using virtual",
        ],
        softKeywords: "final import module override",
        types: cTypes,
        stringPrefixes: "l u u8 r lr ur u8r",
    };
}

/** The rules of C#. */
function createCsharpRules(): ProgramRulesType {
    const verbatim: StringRuleType = {
        open: '@"',
        close: '"',
        multiline: true,
        raw: true,
        doubled: true,
    };

    return {
        keywords: [
            coreKeywords,
            classKeywords,
            "abstract as async await base checked delegate event explicit extern finally fixed foreach get goto implicit in init interface internal is lock namespace operator out override params readonly record ref sealed set sizeof stackalloc struct typeof unsafe using var virtual volatile yield",
        ],
        softKeywords:
            "and ascending by descending file from global group into join let not on or orderby partial required select when where with",
        constants: "true false null",
        types: "bool byte char decimal double dynamic float int long nint nuint object sbyte short string uint ulong ushort void",
        lineComments: ["//"],
        blockComments: true,
        strings: [
            { open: '$"""', close: '"""', multiline: true, raw: true },
            { open: '"""', multiline: true, raw: true },
            { ...verbatim, open: '$@"', interpolation: "{" },
            { ...verbatim, open: '@$"', interpolation: "{" },
            verbatim,
            { open: '$"', close: '"', interpolation: "{" },
            doubleQuoted,
            singleQuoted,
        ],
        directives: true,
    };
}

/** The rules of Go. */
function createGoRules(): ProgramRulesType {
    return {
        keywords: [
            "break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var",
        ],
        constants: "true false nil iota",
        types: "any bool byte comparable error int rune string uint uintptr",
        sizedTypes: true,
        lineComments: ["//"],
        blockComments: true,
        strings: [
            doubleQuoted,
            singleQuoted,
            { open: "`", multiline: true, raw: true },
        ],
    };
}

/** The rules of Rust. */
function createRustRules(): ProgramRulesType {
    return {
        keywords: [
            "as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self static struct super trait type unsafe use where while",
        ],
        softKeywords: "macro_rules union",
        constants: "true false",
        types: "bool char isize Self str usize",
        sizedTypes: true,
        lineComments: ["//"],
        blockComments: true,
        nestedComments: true,
        strings: [{ open: '"', multiline: true }],
        stringPrefixes: "b br c cr r",
        hashAttributes: true,
        rust: true,
    };
}

/** The rules of PHP. */
function createPhpRules(): ProgramRulesType {
    return {
        keywords: [
            coreKeywords,
            classKeywords,
            "abstract and as callable clone declare echo elseif empty endforeach endif endwhile exit extends final finally fn foreach function global goto implements include include_once instanceof insteadof interface isset list match namespace or print readonly require require_once trait unset use var yield",
        ],
        constants: "true false null self parent",
        types: "array bool float int iterable mixed never object string void",
        ignoreCase: true,
        lineComments: ["//", "#"],
        blockComments: true,
        strings: [
            { open: '"', multiline: true, interpolation: "$" },
            { open: "'", multiline: true },
            { open: "`", multiline: true, interpolation: "$" },
        ],
        variables: true,
        hashAttributes: true,
    };
}
