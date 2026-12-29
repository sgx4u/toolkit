import type { CodePatternType } from "../utils/code-cursor.util.js";

/** One way to write a string in a language. */
export type StringRuleType = {
    open: string;
    /** `open` when left out. */
    close?: string;
    /** Goes past the end of the line. */
    multiline?: boolean;
    /** What keeps the next character in the string. A `\` when left out. */
    escape?: "" | "`";
    /** A `\` seldom escapes, as in SQL, where it depends on the database. */
    raw?: boolean;
    /** The closing mark written twice is a character of the string. */
    doubled?: boolean;
    /** What starts code inside the string. `$` starts a variable. */
    interpolation?: ("${" | "#{" | "$(" | "\\(" | "{" | "$")[];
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
    /** A mark such as `<<<NAME`: the string ends at a line with that name. */
    hereDocuments?: RegExp;
    /** Pieces only this language has. They are looked for before all others. */
    ownPatterns?: CodePatternType[];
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
    | "php"
    | "ruby"
    | "swift"
    | "kotlin"
    | "dart"
    | "scala"
    | "powershell"
    | "r"
    | "perl"
    | "lua"
    | "visualbasic"
    | "matlab";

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
    ruby: createRubyRules,
    swift: createSwiftRules,
    kotlin: createKotlinRules,
    dart: createDartRules,
    scala: createScalaRules,
    powershell: createPowershellRules,
    r: createRRules,
    perl: createPerlRules,
    lua: createLuaRules,
    visualbasic: createVisualBasicRules,
    matlab: createMatlabRules,
};

/** The rules of TypeScript. */
function createTypescriptRules(): ProgramRulesType {
    return { ...createTsxRules(), jsx: false };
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
            "abstract as declare from get infer is keyof module namespace of override readonly satisfies set type using",
        types: "any bigint boolean never number object string symbol unknown",
        typesNeedPosition: true,
    };
}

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
            { open: "`", multiline: true, interpolation: ["${"] },
        ],
        regex: true,
        jsx: true,
        fields: true,
        annotations: true,
    };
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
            "and as assert async await break class continue def del elif else finally for from if import in is lambda nonlocal not or pass raise return try while with yield",
        ],
        softKeywords: "case match type",
        constants: "True False None self cls",
        types: "bool bytes dict float int list object set str tuple",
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
            "all alter and any as asc begin between by cascade case check column commit constraint create cross current_timestamp declare default delete desc distinct do drop else end execute exists explain fetch foreign from full function grant group having if ilike in index inner insert intersect into is join key left like limit materialized not nothing offset on or order outer over partition primary procedure recursive references replace returning returns revoke right rollback schema select sequence set table temporary then to transaction trigger truncate union update using values view when where window with",
        ],
        constants: "true false null unknown",
        types: "bigint boolean bytea char date datetime decimal double float int integer interval json jsonb numeric text time timestamp timestamptz uuid varchar",
        ignoreCase: true,
        lineComments: ["--", "# "],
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
            "abstract assert extends final finally implements import instanceof interface package super synchronized throws volatile",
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
    "auto constexpr extern goto inline register restrict sizeof struct typedef typeof union volatile";
const cTypes = "bool char double float int long short signed unsigned void";

/** The rules of C++. */
function createCppRules(): ProgramRulesType {
    return {
        ...createCRules(),
        keywords: [
            coreKeywords,
            cKeywords,
            classKeywords,
            "and concept const_cast decltype delete dynamic_cast explicit export friend mutable namespace noexcept not operator or reinterpret_cast requires static_cast template typename using virtual",
        ],
        softKeywords: "final import module override",
        types: cTypes,
        stringPrefixes: "l u u8 r lr ur u8r",
    };
}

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
            "abstract as async await base delegate event explicit extern finally foreach get goto in init interface internal is lock namespace operator override readonly record ref sealed set sizeof struct typeof unsafe using var virtual volatile yield",
        ],
        softKeywords:
            "and ascending by descending file from group into join let not on or orderby partial required select when where with",
        constants: "true false null",
        types: "bool byte char decimal double dynamic float int long object sbyte short string uint ulong ushort void",
        lineComments: ["//"],
        blockComments: true,
        strings: [
            { open: '$"""', close: '"""', multiline: true, raw: true },
            { open: '"""', multiline: true, raw: true },
            { ...verbatim, open: '$@"', interpolation: ["{"] },
            { ...verbatim, open: '@$"', interpolation: ["{"] },
            verbatim,
            { open: '$"', close: '"', interpolation: ["{"] },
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
        types: "any bool byte error int rune string uint uintptr",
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
            "abstract and as clone declare echo elseif empty endforeach endif endwhile exit extends final finally fn foreach function goto implements include include_once instanceof interface isset list match namespace or print readonly require require_once trait unset use var yield",
        ],
        constants: "true false null self parent",
        types: "array bool float int mixed never object string void",
        ignoreCase: true,
        lineComments: ["//", "#"],
        blockComments: true,
        strings: [
            { open: '"', multiline: true, interpolation: ["$"] },
            { open: "'", multiline: true },
            { open: "`", multiline: true, interpolation: ["$"] },
        ],
        hereDocuments: /<<<[ \t]*(["']?)[a-zA-Z_]\w*\1/y,
        variables: true,
        hashAttributes: true,
    };
}

/** The mark of a text of lines in Ruby and Perl. */
const capitalHereDocumentPattern = /<<[~-]?(["']?)[A-Z_]\w*\1/y;

/** The rules of Ruby. */
function createRubyRules(): ProgramRulesType {
    return {
        keywords: [
            "BEGIN END alias and begin break case class def defined do else elsif end ensure for if in module next not or raise redo rescue retry return super then undef unless until when while yield",
        ],
        constants: "true false nil self",
        lineComments: ["#"],
        strings: [
            { open: '"', multiline: true, interpolation: ["#{"] },
            { open: "'", multiline: true },
            { open: "`", interpolation: ["#{"] },
        ],
        regex: true,
        fields: true,
        hereDocuments: capitalHereDocumentPattern,
        ownPatterns: [
            ["comment", /(?<![^\n])=begin\b[^]*?(?:\n=end[^\n]*|$)/y],
            ["variable", /(?:@@?|\$)[a-zA-Z_]\w*|\$[\d!@&~;,/\\.]/y],
            ["constant", /(?<![\w:)]):(?:[a-zA-Z_]\w*[?!]?|"[^"\n]*")/y],
            ["string", /%[wWiIqQ](?:\([^()]*\)|\[[^\][]*\]|\{[^{}]*\})/y],
        ],
    };
}

/** The rules of Swift. */
function createSwiftRules(): ProgramRulesType {
    return {
        ...createModernRules(),
        keywords: [
            coreKeywords,
            "actor as associatedtype async await catch class defer deinit extension fallthrough fileprivate func guard import in init inout internal is let mutating open operator override private protocol public repeat rethrows some struct subscript super throw throws try typealias var weak where",
        ],
        softKeywords: "any final lazy nonisolated unowned",
        constants: "true false nil self",
        strings: [
            { open: '"""', multiline: true, interpolation: ["\\("] },
            { open: '#"', close: '"#', escape: "" },
            { open: '"', interpolation: ["\\("] },
        ],
        directives: true,
    };
}

/** What Swift, Kotlin, Dart and Scala share. */
function createModernRules(): Omit<ProgramRulesType, "keywords"> {
    return {
        constants: "true false null",
        lineComments: ["//"],
        blockComments: true,
        nestedComments: true,
        strings: [
            {
                open: '"""',
                multiline: true,
                interpolation: ["${", "$"],
            },
            { open: '"', interpolation: ["${", "$"] },
            singleQuoted,
        ],
        annotations: true,
    };
}

/** The rules of Kotlin. */
function createKotlinRules(): ProgramRulesType {
    return {
        ...createModernRules(),
        keywords: [
            "as break by catch class companion continue do else finally for fun if import in init interface is object override package private protected return super suspend this throw try typealias val var when while",
        ],
        softKeywords:
            "abstract actual annotation const crossinline data enum expect external final infix inline inner internal lateinit noinline open operator out public reified sealed tailrec value vararg where",
    };
}

/** The rules of Dart. */
function createDartRules(): ProgramRulesType {
    const { strings, ...rules } = createModernRules();

    return {
        ...rules,
        keywords: [
            coreKeywords,
            "abstract as assert async await catch class export extends extension external factory final finally implements import in is late library mixin new on part required rethrow super sync this throw try typedef var with yield",
        ],
        softKeywords: "base covariant get hide interface of sealed set show",
        types: "bool double dynamic int num void",
        strings: [
            { open: "'''", multiline: true, interpolation: ["${", "$"] },
            { open: "'", interpolation: ["${", "$"] },
            ...strings,
        ],
    };
}

/** The rules of Scala. */
function createScalaRules(): ProgramRulesType {
    return {
        ...createModernRules(),
        keywords: [
            "abstract case catch class def do else enum extends final finally for given if implicit import lazy match new object override package private protected return sealed super then this throw trait try type val var while with yield",
        ],
        softKeywords: "end extension inline opaque open using",
    };
}

/** The rules of PowerShell. */
function createPowershellRules(): ProgramRulesType {
    return {
        keywords: [
            "begin break catch class continue do else elseif end enum exit filter finally for foreach function if in param process return switch throw trap try until using while",
        ],
        ignoreCase: true,
        lineComments: ["#"],
        strings: [
            {
                open: '@"',
                close: '\n"@',
                multiline: true,
                escape: "`",
                interpolation: ["$(", "$"],
            },
            { open: "@'", close: "\n'@", multiline: true, escape: "" },
            {
                open: '"',
                multiline: true,
                doubled: true,
                escape: "`",
                interpolation: ["$(", "$"],
            },
            { open: "'", multiline: true, doubled: true, escape: "" },
        ],
        plainNames: true,
        ownPatterns: [
            ["comment", /<#[^]*?(?:#>|$)/y],
            ["variable", /[$@](?:\w+:)?[a-zA-Z_]\w*|\$(?:\{[^}\n]*\}?|[?^$])/y],
            ["function", /[a-zA-Z]+-[a-zA-Z]\w*/y],
            [
                "keyword",
                /-(?:[ci]?(?:eq|ne|[gl][te]|(?:not)?(?:like|match|contains|in)|replace)|and|or|not|is|as|split|join|f)\b/iy,
            ],
            ["attribute", /(?<=\s)-[a-zA-Z]\w*/y],
            ["type", /(?<![\w)])\[[a-zA-Z][\w.]*(?:\[\])?\]/y],
        ],
    };
}

/** The rules of R. */
function createRRules(): ProgramRulesType {
    return {
        keywords: [
            "break else for function if in library next repeat require return while",
        ],
        constants: "TRUE FALSE NULL NA Inf NaN T F",
        lineComments: ["#"],
        strings: [
            { open: '"', multiline: true },
            { open: "'", multiline: true },
            { open: "`" },
        ],
        ownPatterns: [
            ["operator", /%[^%\s]*%/y],
            // A dot is an ordinary letter of a name.
            ["function", /[a-zA-Z]\w*(?:\.\w+)+(?=\()/y],
            ["plain", /[a-zA-Z]\w*(?:\.\w+)+/y],
        ],
    };
}

/** The rules of Perl. */
function createPerlRules(): ProgramRulesType {
    return {
        keywords: [
            "and cmp die do else elsif eq for foreach ge grep gt if last le local lt map my ne next no not or our package print redo require return say split sub unless until use while xor",
        ],
        lineComments: ["#"],
        strings: [
            { open: '"', multiline: true, interpolation: ["$"] },
            { open: "'", multiline: true },
            { open: "`", interpolation: ["$"] },
        ],
        regex: true,
        hereDocuments: capitalHereDocumentPattern,
        ownPatterns: [
            ["comment", /(?<![^\n])=[a-z][^]*?(?:\n=cut[^\n]*|$)/y],
            [
                "variable",
                /\$(?:#?(?:\w|::)+|\{\^?\w+\}|\$+\w*|#(?=[{$])|[!@&,;./\\](?!\w))|@\$?(?:\w|::)+/y,
            ],
            [
                "regex",
                /(?:(?:s|tr|y)\/(?:\\.|[^/\\\n])*|m|qr)\/(?:\\.|[^/\\\n])*\/[a-z]*|(?:s|m|qr)(?:\{(?:\\.|[^{}\\\n])*\}){1,2}[a-z]*/y,
            ],
            [
                "string",
                /q[qw]?(?:\([^()]*\)|\[[^\][]*\]|\{[^{}]*\}|\/[^/]*\/|\|[^|]*\|)/y,
            ],
        ],
    };
}

/** The rules of Lua. */
function createLuaRules(): ProgramRulesType {
    return {
        keywords: [
            "and break do else elseif end for function goto if in local not or repeat return then until while",
        ],
        constants: "true false nil self",
        lineComments: ["--"],
        strings: [
            doubleQuoted,
            singleQuoted,
            { open: "[[", close: "]]", multiline: true, escape: "" },
        ],
        ownPatterns: [["comment", /--\[(=*)\[[^]*?(?:\]\1\]|$)/y]],
    };
}

/** The rules of Visual Basic. */
function createVisualBasicRules(): ProgramRulesType {
    return {
        keywords: [
            "and andalso as byref byval call case catch class const continue declare dim do each else elseif end enum event exit finally for friend function get handles if implements imports in inherits interface is isnot let like loop me mod module mybase namespace new next not of on option optional or orelse overridable overrides partial private property protected public raiseevent readonly redim resume return select set shadows shared static step structure sub then throw to try until using wend when while with xor",
        ],
        constants: "true false nothing",
        types: "boolean byte char currency date decimal double integer long object short single string variant",
        ignoreCase: true,
        lineComments: ["'"],
        strings: [
            {
                open: '$"',
                close: '"',
                doubled: true,
                escape: "",
                interpolation: ["{"],
            },
            { open: '"', doubled: true, escape: "" },
        ],
        directives: true,
        plainNames: true,
    };
}

/** The rules of MATLAB. */
function createMatlabRules(): ProgramRulesType {
    return {
        keywords: [
            "arguments break case catch classdef continue else elseif end for function global if methods otherwise parfor persistent properties return switch try while",
        ],
        constants: "true false pi Inf NaN eps",
        lineComments: ["%"],
        strings: [
            { open: '"', doubled: true, escape: "" },
            { open: "'", doubled: true, escape: "" },
        ],
        ownPatterns: [
            ["comment", /%\{[ \t]*\r?\n[^]*?(?:\n[ \t]*%\}|$)/y],
            // Right after a value it turns a matrix over.
            ["operator", /(?<=[\w)\]}.'])'/y],
        ],
        plainNames: true,
    };
}
