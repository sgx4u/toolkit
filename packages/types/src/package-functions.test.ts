import { convertKeys, getPath } from "@sgx4u/object";
import {
    toCamelCase,
    toKebabCase,
    toPascalCase,
    toSnakeCase,
} from "@sgx4u/string";
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
    CamelCase,
    CamelCaseKeys,
    KebabCase,
    PascalCase,
    PathOf,
    PathValue,
    SnakeCase,
} from "./index.js";

/**
 * Holds the types to the functions they describe. The expected value is typed
 * by the type, so the type check holds it to the type and the run holds it to
 * the function.
 */

const identifiers = [
    "",
    "foo",
    "Foo",
    "FOO",
    "fooBar",
    "FooBar",
    "foo_bar",
    "FOO_BAR",
    "foo-bar",
    "foo bar",
    "  foo__bar--baz  ",
    "foo.bar/baz",
    "userID",
    "userId2",
    "XMLHttpRequest",
    "parseHTMLToJSON",
    "version2Beta",
    "v1.2",
    "md5Hash",
    "sha256",
    "2faEnabled",
    "3D model",
    "2_3_ab",
    "404",
    "don't stop",
    "it’s",
    "'quoted'",
    "rock'n'roll",
    "a1'b",
    "@scope/name",
    "$price#tag",
    "A",
    "aB",
    "ABc",
    "IDs",
    "APIs",
    "userIDs",
    "getURLsNow",
    "IDs_a",
    "IDs a",
    "URLsAPI",
    "IDs2",
    "IDs's",
    "IDs’s",
    "isDone",
    "As",
    "aBs",
    "XMLsomething",
    "IDsé",
    "éCole",
    "ÉCOLE_nom",
    "straßeName",
    "日本Go",
    "日本go",
    "日'本",
    "O'Brien",
    "SHA256sum",
    "MD5",
    // Every ASCII separator, then every digit.
    'a\tb\nc\rd\ve\ff!g"h#i$j%k&l(m)n*o+p,q:r;s<t=u>v?w@x[y\\z]a^b`c{d|e}f~g',
    "a0b1c2d3e4f5g6h7i8j9k",
] as const;

type Identifier = (typeof identifiers)[number];

/** What each type gives for each identifier, spelled out as a mapped type. */
const camel: { [Text in Identifier]: CamelCase<Text> } = {
    "": "",
    foo: "foo",
    Foo: "foo",
    FOO: "foo",
    fooBar: "fooBar",
    FooBar: "fooBar",
    foo_bar: "fooBar",
    FOO_BAR: "fooBar",
    "foo-bar": "fooBar",
    "foo bar": "fooBar",
    "  foo__bar--baz  ": "fooBarBaz",
    "foo.bar/baz": "fooBarBaz",
    userID: "userId",
    userId2: "userId2",
    XMLHttpRequest: "xmlHttpRequest",
    parseHTMLToJSON: "parseHtmlToJson",
    version2Beta: "version2Beta",
    "v1.2": "v12",
    md5Hash: "md5Hash",
    sha256: "sha256",
    "2faEnabled": "2faEnabled",
    "3D model": "3dModel",
    "2_3_ab": "23ab",
    "404": "404",
    "don't stop": "dontStop",
    "it’s": "its",
    "'quoted'": "quoted",
    "rock'n'roll": "rocknroll",
    "a1'b": "a1B",
    "@scope/name": "scopeName",
    "$price#tag": "priceTag",
    A: "a",
    aB: "aB",
    ABc: "aBc",
    IDs: "ids",
    APIs: "apis",
    userIDs: "userIds",
    getURLsNow: "getUrlsNow",
    IDs_a: "idsA",
    "IDs a": "idsA",
    URLsAPI: "urlsApi",
    IDs2: "ids2",
    "IDs's": "idss",
    "IDs’s": "idss",
    isDone: "isDone",
    As: "as",
    aBs: "aBs",
    XMLsomething: "xmLsomething",
    IDsé: "iDsé",
    éCole: "éCole",
    ÉCOLE_nom: "écoleNom",
    straßeName: "straßeName",
    日本Go: "日本Go",
    日本go: "日本Go",
    "日'本": "日本",
    "O'Brien": "obrien",
    SHA256sum: "sha256Sum",
    MD5: "md5",
    'a\tb\nc\rd\ve\ff!g"h#i$j%k&l(m)n*o+p,q:r;s<t=u>v?w@x[y\\z]a^b`c{d|e}f~g':
        "aBCDEFGHIJKLMNOPQRSTUVWXYZABCDEFG",
    a0b1c2d3e4f5g6h7i8j9k: "a0B1C2D3E4F5G6H7I8J9K",
};

describe("case types", () => {
    it("matches toCamelCase", () => {
        for (const text of identifiers) {
            expect(toCamelCase(text), text).toBe(camel[text]);
        }
    });

    it("matches the other converters", () => {
        const pascal: PascalCase<"parseHTMLToJSON"> = "ParseHtmlToJson";
        const snake: SnakeCase<"parseHTMLToJSON"> = "parse_html_to_json";
        const kebab: KebabCase<"version2Beta"> = "version-2-beta";

        expect(toPascalCase("parseHTMLToJSON")).toBe(pascal);
        expect(toSnakeCase("parseHTMLToJSON")).toBe(snake);
        expect(toKebabCase("version2Beta")).toBe(kebab);
    });

    it("matches convertKeys", () => {
        type Row = { user_id: number; tag_list: { tag_name: string }[] };
        const row: Row = { user_id: 1, tag_list: [{ tag_name: "a" }] };
        const expected: CamelCaseKeys<Row> = {
            userId: 1,
            tagList: [{ tagName: "a" }],
        };

        expect(
            convertKeys<CamelCaseKeys<Row>>({
                object: row,
                convert: toCamelCase,
                deep: true,
            }),
        ).toEqual(expected);
    });
});

describe("path types", () => {
    type Data = {
        users: { name: string; tags: string[] }[];
        meta: Record<string, number>;
        pair: [number, { done: boolean }];
        at: Date;
    };
    const data: Data = {
        users: [{ name: "Ann", tags: ["a"] }],
        meta: { total: 1 },
        pair: [1, { done: true }],
        at: new Date(0),
    };

    it("reads every PathOf path with getPath", () => {
        const paths = [
            "users",
            "users[0]",
            "users[0].name",
            "users[0].tags",
            "users[0].tags[0]",
            "meta",
            "meta.total",
            "pair",
            "pair[0]",
            "pair[1]",
            "pair[1].done",
            "at",
        ] satisfies PathOf<Data>[];

        for (const path of paths) {
            expect(getPath({ object: data, path }), path).toBeDefined();
        }
    });

    it("types what getPath returns", () => {
        const name = getPath<PathValue<Data, "users.0.name">>({
            object: data,
            path: "users.0.name",
        });
        const length: PathValue<Data, "users.length"> = 1;
        const missing: PathValue<Data, "at.getTime"> = undefined;

        expectTypeOf(name).toEqualTypeOf<string | undefined>();
        expect(name).toBe("Ann");
        expect(getPath({ object: data, path: "users.length" })).toBe(length);
        expect(getPath({ object: data, path: "at.getTime" })).toBe(missing);
        expect(getPath({ object: data, path: "" })).toBe(missing);
    });
});
