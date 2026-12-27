import { describe, expect, it } from "vitest";
import { parseYaml } from "./parse-yaml.js";

const workflow = `name: ci
on:
    push:
        branches: [develop, "release/**"]
    pull_request:
jobs:
    test:
        runs-on: \${{ matrix.os }}
        strategy:
            matrix:
                os: [ubuntu-latest, windows-latest]
                node: [22, 24]
        steps:
            - uses: actions/checkout@v4
            - name: Install
              run: |
                  pnpm install --frozen-lockfile
                  pnpm build
            - run: >-
                  pnpm test
                  --coverage
              if: always() # keep going
`;

const compose = `x-logging: &logging
  driver: json-file
  options: { max-size: 10m }
services:
  web:
    image: nginx:1.27
    ports:
      - "8080:80"
    logging: *logging
  worker:
    <<: &base
      restart: unless-stopped
      environment:
        DEBUG: "no"
    image: worker
`;

const openApi = `openapi: 3.1.0
info:
  title: Pets
  version: "1.0"
paths:
  /pets/{id}:
    get:
      parameters:
      - name: id
        in: path
        required: true
        schema: {type: integer, minimum: 1}
      responses:
        '200':
          description: A pet.
            With its name.
        default: {description: 'It''s an error'}
`;

const frontMatter = `title: "Hello: a post"
date: 2024-01-01
draft: no
tags:
- yaml
- front matter
summary: >
  One line
  of text.

  A second paragraph.
`;

describe("parseYaml", () => {
    it("reads a GitHub workflow", () => {
        expect(parseYaml(workflow)).toEqual({
            success: true,
            value: {
                name: "ci",
                on: {
                    push: { branches: ["develop", "release/**"] },
                    pull_request: null,
                },
                jobs: {
                    test: {
                        "runs-on": "${{ matrix.os }}",
                        strategy: {
                            matrix: {
                                os: ["ubuntu-latest", "windows-latest"],
                                node: [22, 24],
                            },
                        },
                        steps: [
                            { uses: "actions/checkout@v4" },
                            {
                                name: "Install",
                                run: "pnpm install --frozen-lockfile\npnpm build\n",
                            },
                            {
                                run: "pnpm test --coverage",
                                if: "always()",
                            },
                        ],
                    },
                },
            },
        });
    });

    it("reads a Compose file with anchors and merge keys", () => {
        const logging = {
            driver: "json-file",
            options: { "max-size": "10m" },
        };

        expect(parseYaml({ text: compose, hasMergeKeys: true })).toEqual({
            success: true,
            value: {
                "x-logging": logging,
                services: {
                    web: { image: "nginx:1.27", ports: ["8080:80"], logging },
                    worker: {
                        restart: "unless-stopped",
                        environment: { DEBUG: "no" },
                        image: "worker",
                    },
                },
            },
        });
    });

    it("reads an OpenAPI file and front matter", () => {
        expect(parseYaml(openApi)).toMatchObject({
            value: {
                info: { version: "1.0" },
                paths: {
                    "/pets/{id}": {
                        get: {
                            parameters: [
                                { name: "id", schema: { minimum: 1 } },
                            ],
                            responses: {
                                "200": {
                                    description: "A pet. With its name.",
                                },
                                default: { description: "It's an error" },
                            },
                        },
                    },
                },
            },
        });
        expect(parseYaml(frontMatter)).toEqual({
            success: true,
            value: {
                title: "Hello: a post",
                date: "2024-01-01",
                draft: "no",
                tags: ["yaml", "front matter"],
                summary: "One line of text.\nA second paragraph.\n",
            },
        });
    });

    it.each([
        ["", null],
        ["# only a comment\n", null],
        ["---\n", null],
        ["\uFEFFa: 1\r\nb: |\r\n  x\r\n", { a: 1, b: "x\n" }],
        ['{"a": [1, "\\u00e9\\ud83d\\ude00"]}', { a: [1, "é😀"] }],
        ["[0x1F, 0o17, +12, -1.5e3, .5, 1.]", [31, 15, 12, -1500, 0.5, 1]],
        [
            "[True, NULL, ~, .inf, -.Inf]",
            [true, null, null, Infinity, -Infinity],
        ],
        [
            "[yes, off, 1_000, 1:30, 0b1, =]",
            ["yes", "off", "1_000", "1:30", "0b1", "="],
        ],
        [
            "[!!str 1, !!int '2', !!float 3, ! 4, !<tag:yaml.org,2002:str> 5]",
            ["1", 2, 3, "4", "5"],
        ],
        ["true: 1\n80: 2", { true: 1, "80": 2 }],
        ["a: &x one\nb: *x\n*x : 2", { a: "one", b: "one", one: 2 }],
        ["%YAML 1.2\n---\na: 1\n...\n", { a: 1 }],
        ['a: "\u007f\uFEFF"', { a: "\u007f\uFEFF" }],
    ])("reads %j", (text, value) => {
        expect(parseYaml(text)).toEqual({ success: true, value });
    });

    it("reads .nan as not a number", () => {
        expect(parseYaml(".nan")).toEqual({
            success: true,
            value: Number.NaN,
        });
    });

    it("keeps __proto__ as an own key", () => {
        const reading = parseYaml("__proto__: { a: 1 }\nb: &b 1");
        const value = reading.success ? (reading.value as object) : {};

        expect(Object.keys(value)).toEqual(["__proto__", "b"]);
        expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
    });

    it("gives each alias its own copy", () => {
        const reading = parseYaml("a: &x { b: [1], __proto__: 2 }\nc: *x");
        const value = (reading.success ? reading.value : {}) as {
            a: object;
            c: object;
        };

        expect(value.c).toEqual(value.a);
        expect(value.c).not.toBe(value.a);
        expect(Object.keys(value.c)).toEqual(["b", "__proto__"]);
    });

    it("treats << as an ordinary key without the option", () => {
        expect(parseYaml("a: &a {x: 1}\nb: {<<: *a}")).toEqual({
            success: true,
            value: { a: { x: 1 }, b: { "<<": { x: 1 } } },
        });
    });

    it("lets a written key and an earlier map win a merge", () => {
        const text =
            "a: &a {x: 1, y: 1}\nb: &b {y: 2, z: 2}\nc: {z: 3, <<: [*a, *b], x: 3}";

        expect(parseYaml({ text, hasMergeKeys: true })).toMatchObject({
            value: { c: { x: 3, y: 1, z: 3 } },
        });
    });

    it.each([
        ["a: 1\na: 2", 'the key "a" is repeated', 2],
        ["1: a\n'1': b", 'the key "1" is repeated', 2],
        ["a:\n\tb: 1", "a tab cannot indent", 2],
        ["a: 1\n---\nb: 2", "the text holds more than one document", 2],
        ["a: !Ref x", "the tag !Ref is not read", 1],
        ["a: !!int x", "the value does not fit the tag !!int", 1],
        ["a: !!map []", "the value does not fit the tag !!map", 1],
        ["? a\n: b", "keys written with ? are not read", 1],
        ["[a]: b", "a key must be text", 1],
        ["{[a]: b}", "a key must be text", 1],
        ["a: b: c", "a map cannot start here", 1],
        ["a: - b", "a list cannot start here", 1],
        [
            "a: [1,\n2]",
            "a line inside [] or {} is not indented enough, in the [] or {} opened on line 1",
            2,
        ],
        [
            'a: "abc\nb: 2',
            "a line of quoted text is not indented enough, in the quote opened on line 1",
            2,
        ],
        [
            "a: 'abc\n\nb: 2",
            "a line of quoted text is not indented enough, in the quote opened on line 1",
            3,
        ],
        [
            "a: [1, 2\nb: 3",
            "a line inside [] or {} is not indented enough, in the [] or {} opened on line 1",
            2,
        ],
        [
            "a: {x: 1\nb: 3",
            "a line inside [] or {} is not indented enough, in the [] or {} opened on line 1",
            2,
        ],
        [
            "a: {x: 1\n  y: 2",
            "expected , or }, in the [] or {} opened on line 1",
            2,
        ],
        ["a: [1\n}", "expected , or ], in the [] or {} opened on line 1", 2],
        ["a: [1}", "expected , or ]", 1],
        ["a: [1", "[] or {} is not closed", 1],
        ["a: 'x", "a quote is not closed", 1],
        ['a: "\\q"', "an escape in double quoted text is not valid", 1],
        ["a: *x", "no anchor is named x", 1],
        ["a: &x [*x]", "an alias stands inside its anchor", 1],
        ["3.10: x", "quote a key that is empty, null or an unusual number", 1],
        ["~: x", "quote a key that is empty, null or an unusual number", 1],
        [
            "a: 9007199254740993",
            "a whole number is too large to read exactly",
            1,
        ],
        ["a: 1e999", "a number is too large", 1],
        ["a: \u0000", "the character U+0000 is not allowed", 1],
        ["a: \u007f", "the character U+007F is not allowed", 1],
        ["a: 1\n # b\n  c: 2", "the indentation is wrong", 3],
        [`${"a".repeat(1025)}: 1`, "a key is too long", 1],
        [`${"- ".repeat(501)}a`, "the nesting is too deep", 1],
        [`${"[".repeat(501)}`, "the nesting is too deep", 1],
    ])("refuses %j", (text, reason, line) => {
        expect(parseYaml(text)).toEqual({ success: false, reason, line });
    });

    it.each(["<<: 1", "<<: [1]", "<<: {a: 1}\n<<: {b: 2}"])(
        "refuses the merge %j",
        (text) => {
            expect(parseYaml({ text, hasMergeKeys: true })).toMatchObject({
                success: false,
            });
        },
    );

    it.each([
        ["x: &a\n  y: &a 2\nz: *a", { x: { y: 2 }, z: 2 }],
        ["[&a [&a x], *a]", [["x"], "x"]],
        ["x: &a\n  &a k: v\nz: *a", { x: { k: "v" }, z: "k" }],
        ["x: &a {&a k: v}\nz: *a", { x: { k: "v" }, z: "k" }],
        ["x: &a\n  - &a [1]\nz: *a", { x: [[1]], z: [1] }],
    ])("gives an alias the latest anchor of its name in %j", (text, value) => {
        expect(parseYaml(text)).toEqual({ success: true, value });
    });

    it("merges the latest anchor of a name", () => {
        const text = "x: &a\n  y: &a {p: 1}\nz: {<<: *a}";

        expect(parseYaml({ text, hasMergeKeys: true })).toMatchObject({
            value: { z: { p: 1 } },
        });
    });

    // The lines after the bad one show that the reader's place is not reported.
    const rest = "\n\n\n# c\n\nz: 1\n";

    it.each([
        ["a: 1\na: 2\n", 2],
        [`a: 1\nb: 2\na: 3${rest}`, 3],
        [`k: !!bool${rest}`, 1],
        [`k: !!int |\n  x${rest}`, 1],
        [`k: !!int\n\n  x${rest}`, 1],
        [`k: !!map\n  - a${rest}`, 1],
        [`k: !!seq\n\n  b: 1${rest}`, 1],
        [`- !!float${rest}`, 1],
        [`[!!int\n]${rest}`, 1],
        [`a: 1\na:\n  - 1\n  - 2${rest}`, 2],
        [`a: 1\na: |\n  x${rest}`, 2],
        [`{a: 1,\n a: [\n  2]}${rest}`, 2],
        [`{3.10\n\n: x}${rest}`, 1],
        [`{~\n}${rest}`, 1],
        [`{[a]\n}${rest}`, 1],
        [`{*x\n\n: 1}${rest}`, 1],
        [`{9007199254740993\n}${rest}`, 1],
        [`[\n a]: b${rest}`, 1],
        [`["a\n b": 1]${rest}`, 1],
        [`a: 1\n"b\n c": 2${rest}`, 2],
        [`a: 1\nfoo\n  bar\nc: 2${rest}`, 2],
        [`a: 1\nb: "x\n  y\n\n\n`, 2],
        [`a: 'x\n\n---\n'${rest}`, 1],
        [`a: [1,${rest.replaceAll("\nz", "\n z")}`, 1],
        [`a: [1, [2],\n\n`, 1],
        [`a: {b: [\n\n`, 1],
        [`a: [\n  {b: 1\n\n`, 2],
        [`- [a,\n...\n]${rest}`, 1],
        [`--- |2\n  x${rest}`, 1],
        [`a: |\n     \n\n  x${rest}`, 2],
        ["%YAML 1.2\n", 1],
        [`%YAML 1.2${rest}`, 1],
    ])("names the line of what is wrong in %j", (text, line) => {
        expect(parseYaml(text)).toMatchObject({ success: false, line });
    });

    it.each([
        [`a:\n  <<: 1\n  c: 2\n  d: 3`, 2],
        [`<<: {a: 1}\n<<: {b: 2}${rest}`, 2],
        [`a: 1\n<<:\n  - {b: 1}\n  - 2${rest}`, 2],
        [`{<<: 1,\n b: 2}${rest}`, 1],
    ])("names the line of a refused merge in %j", (text, line) => {
        expect(parseYaml({ text, hasMergeKeys: true })).toMatchObject({
            success: false,
            line,
        });
    });

    it("reads a tag on the line after its anchor in []", () => {
        expect(parseYaml("[&a\n !!str 1, *a]")).toEqual({
            success: true,
            value: ["1", "1"],
        });
    });

    it.each([
        ["key: [\n  a,\n  b\n]\nnext: 1", { key: ["a", "b"], next: 1 }],
        ["key: {\n  a: 1\n}", { key: { a: 1 } }],
        [
            "a:\n  b:\n    c: [\n      1,\n    ] # end\n    d: {\n    }\n",
            { a: { b: { c: [1], d: {} } } },
        ],
        ["- k: [\n    [x\n  ]\n  ]\n  j: 1", [{ k: [["x"]], j: 1 }]],
        ["- [\n  a\n]", [["a"]]],
        ["a: [[1\n], 2]", { a: [[1], 2] }],
        ["a: {x: [1\n], y: 2}", { a: { x: [1], y: 2 } }],
    ])("reads a closing mark at the column of its key: %j", (text, value) => {
        expect(parseYaml(text)).toEqual({ success: true, value });
    });

    it.each([
        ["a:\n  b: [\n    1\n]", 2],
        ["a: [\n  1\n, 2]", 1],
    ])("refuses %j, which is not indented enough", (text, openLine) => {
        expect(parseYaml(text)).toMatchObject({
            reason: `a line inside [] or {} is not indented enough, in the [] or {} opened on line ${openLine}`,
        });
    });

    it("reads 500 levels and a key of 1024 characters", () => {
        const key = "a".repeat(1024);

        expect(parseYaml(`${"- ".repeat(500)}a`).success).toBe(true);
        expect(parseYaml(`${"[".repeat(500)}${"]".repeat(500)}`).success).toBe(
            true,
        );
        expect(parseYaml(`${key}: 1`)).toEqual({
            success: true,
            value: { [key]: 1 },
        });
        expect(parseYaml(`[${key}: 1]`).success).toBe(true);
    });

    it("refuses aliases that expand to too much", () => {
        const names = "abcdefghij";
        const lines = [...names].map((name, index) =>
            index === 0
                ? `${name}: &${name} [x, x, x, x, x, x, x, x, x]`
                : `${name}: &${name} [${`*${names[index - 1]!}, `.repeat(9)}]`,
        );

        expect(parseYaml(lines.join("\n"))).toMatchObject({
            reason: "the aliases expand to too much data",
        });
    });

    it("reads aliases of 1,000,000 and refuses one more", () => {
        const aliased = (length: number) =>
            parseYaml(`a: &a ${"x".repeat(length)}\nb: *a`);

        expect(aliased(999_999).success).toBe(true);
        expect(aliased(1_000_000)).toMatchObject({
            reason: "the aliases expand to too much data",
        });
    });

    it.each([
        ["a: x\n\t\n  y", 2],
        ['a: "x\n\t\n  y"', 2],
        ["a: 'x\n\t\n  y'", 2],
        ['a: "x\\\n\t\n  y"', 2],
        ["k: [x\n\t\n  y]", 2],
        ["a:\n  b: x\n \t\n    y", 3],
    ])("refuses %j, where a tab indents an empty line", (text, line) => {
        expect(parseYaml(text)).toEqual({
            success: false,
            reason: "a tab cannot indent",
            line,
        });
    });

    it.each([
        ["a: x\n \t\n  y", { a: "x\ny" }],
        ['a: "x\n \t\n  y"', { a: "x\ny" }],
        ["x\n\t\ny", "x\ny"],
        ["a: x\n\t\nb: 1", { a: "x", b: 1 }],
        ["k: [x,\n\t\n  y]", { k: ["x", "y"] }],
    ])("reads %j, where a tab does not indent", (text, value) => {
        expect(parseYaml(text)).toEqual({ success: true, value });
    });

    it("refuses anchors that nest too deep", () => {
        const lines = Array.from({ length: 600 }, (_, index) =>
            index === 0
                ? "a0: &a0 [x]"
                : `a${index}: &a${index} [*a${index - 1}]`,
        );

        expect(parseYaml(lines.join("\n"))).toMatchObject({
            reason: "the nesting is too deep",
        });
    });

    it.each([
        "[&x[a]]",
        "[&x{}]",
        "a: [!!seq[1]]",
        "{k: !!map{a: 1}}",
        "[![a]]",
    ])("refuses %s, where an anchor or a tag touches its value", (text) => {
        expect(parseYaml(text)).toMatchObject({
            reason: "a space must follow an anchor or a tag",
        });
    });

    it.each(["{*x :v}", "[*x :v]"])(
        "refuses %s, where a value touches the colon of an alias",
        (text) => {
            expect(parseYaml(`p: &x k\nq: ${text}`)).toMatchObject({
                success: false,
            });
        },
    );
});
