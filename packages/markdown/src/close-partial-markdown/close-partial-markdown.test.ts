import { describe, expect, it } from "vitest";
import { readMarkdownBlocks } from "../utils/markdown-blocks.util.js";
import { stripMarkdown } from "../strip-markdown/strip-markdown.js";
import { closePartialMarkdown } from "./close-partial-markdown.js";

describe("closePartialMarkdown", () => {
    it.each([
        ["This is **bol", "This is **bol**"],
        ["This is __bol", "This is __bol__"],
        ["an *ita", "an *ita*"],
        ["an _ita", "an _ita_"],
        ["~~gone", "~~gone~~"],
        ["~~gone~", "~~gone~~"],
        ["**bold*", "**bold**"],
        ["***both", "***both***"],
        ["**a _b", "**a _b_**"],
        ["**bold ", "**bold** "],
        ["**bold\n", "**bold**\n"],
        ["**over\ntwo lines", "**over\ntwo lines**"],
        ["Run `npm te", "Run `npm te`"],
        ["``a ` b`", "``a ` b``"],
        ["``a ```", "``a ``` ``"],
        ["un**frig", "un**frig**"],
        ["**see `x", "**see `x`**"],
        ["`a **b", "`a **b`"],
        ["Hello **", "Hello "],
        ["Hello `", "Hello "],
        ["Hello **_", "Hello "],
        ["**", ""],
        ["- **ite", "- **ite**"],
        ["- [x] **do", "- [x] **do**"],
        ["1. a\n2. `b", "1. a\n2. `b`"],
        ["## The **pla", "## The **pla**"],
        ["> quote **x", "> quote **x**"],
        ["| a | **b", "| a | **b**"],
        ["See [the docs](https://exa", "See the docs"],
        ['See [the docs](https://e.com "Ti', "See the docs"],
        ["See [the docs](", "See the docs"],
        ["See [the doc", "See the doc"],
        ["See [the docs][re", "See the docs"],
        ["[**bo", "**bo**"],
        ["An ![image](https://exa", "An "],
        ["An ![ima", "An "],
        ["**![al", ""],
        ["**see https://a.com/x_y", "**see https://a.com/x_y**"],
    ])("closes %j", (partial, expected) => {
        expect(closePartialMarkdown(partial)).toBe(expected);
    });

    it.each([
        ["```js\nconst a", "```js\nconst a\n```"],
        ["```", "```\n```"],
        ["~~~~\na\n```\n", "~~~~\na\n```\n~~~~"],
        ["```\na\n``", "```\na\n```"],
        ["- item\n\n  ```sh\n  ls", "- item\n\n  ```sh\n  ls\n  ```"],
        ["- ```sh\n  ls", "- ```sh\n  ls\n  ```"],
        ["> ```\n> a", "> ```\n> a\n> ```"],
        ["```\na **b [c](d", "```\na **b [c](d\n```"],
    ])("closes the fence of %j", (partial, expected) => {
        expect(closePartialMarkdown(partial)).toBe(expected);
    });

    it.each([
        "",
        "**bold** and *italic*, ~~old~~, `code`",
        '[a](https://e.com/x_(y) "T") ![b](c.png) <https://a.com/_x>',
        "[a][r] and [b] and [x]: y",
        "snake_case, __init__ and 2 * 3, 2*3, 2**10",
        "Use *.ts and src/*/a files, about ~5 minutes",
        "```a``` text",
        "```\n**a\n```\n",
        "```\n```\ndone",
        "    **code",
        "text **a\n\n",
        "Intro\n***",
        "Intro\n___",
        "> Intro\n> * * *",
        "***",
        "* one\n* two",
        "a \\*literal",
        "`**` and `[x](`",
        "| `a|b` |\n",
        "list[0 and arr[",
        "a (*) and [_] b",
    ])("leaves %j as it is", (markdown) => {
        expect(closePartialMarkdown(markdown)).toBe(markdown);
    });

    it("never throws while a reply streams", () => {
        const reply =
            '# A\n\n- **b** `c` [d](https://e.com "f")\n\n```ts\nconst g = 1;\n```\n\n> *h* ![i](j.png)\n';

        for (let end = 0; end <= reply.length; end += 1) {
            expect(typeof closePartialMarkdown(reply.slice(0, end))).toBe(
                "string",
            );
        }
        expect(closePartialMarkdown(reply)).toBe(reply);
    });
});

describe("closePartialMarkdown indented code", () => {
    it("does not close backticks in finished indented code", () => {
        const text = "Intro:\n\n    ```\n\nDone.";
        expect(closePartialMarkdown(text)).toBe(text);
    });

    it("closes a fence indented in a list item", () => {
        expect(closePartialMarkdown("- a\n\n    ```\n    b")).toBe(
            "- a\n\n    ```\n    b\n    ```",
        );
    });
});

describe("closePartialMarkdown cut at a backslash", () => {
    it.each([
        ["**bold text\\", "**bold text**"],
        ["see **C:\\Users\\", "see **C:\\Users**"],
        ["*a \\", "*a* "],
        ["**https://a.com/x\\", "**https://a.com/x**"],
        ["**\\", ""],
        ["**a\\\\", "**a\\\\**"],
        ["**run `C:\\", "**run `C:\\`**"],
        ["C:\\Users\\", "C:\\Users\\"],
    ])("closes %j", (text, expected) => {
        expect(closePartialMarkdown(text)).toBe(expected);
    });
});

describe("closePartialMarkdown of paths and a byte order mark", () => {
    it.each([
        "Files in src/**/*.ts are checked.",
        "Run it on **/*.test.ts",
        "**Note:** see src/**/*.ts",
        "Look in src/*",
        "Skip **/node_modules/**",
        "Every file.* in a/b/*_test.go",
    ])("leaves %j as it is", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });

    it.each([
        ["**see src/**/*.ts", "**see src/**/*.ts**"],
        ["**docs/**", "**docs/**"],
        ["this and/**or", "this and/**or**"],
    ])("closes %j", (text, closed) => {
        expect(closePartialMarkdown(text)).toBe(closed);
    });

    it("reads past a byte order mark and keeps it", () => {
        expect(closePartialMarkdown("\uFEFF```js\na\n```")).toBe(
            "\uFEFF```js\na\n```",
        );
    });
});

describe("closePartialMarkdown of files, definitions and raw HTML", () => {
    it.each([
        "Open pages/_app.tsx",
        "See app/_layout.tsx",
        "Edit docs/_index.md",
        "Edit src/*Service.ts",
        "a/__init__.py",
        "Go to #_anchor or ?q=*a",
        "See https://x.io/a_(b)_c?d=*e now.",
        "Write to _a@x.io or <_a@x.io>",
        "See [1].\n\n[1]: /docs/_intro",
        '[a]: /x "see *this"\n[b]: <https://e.com/_y>',
        "> [a]: /x_",
        "<!-- TODO rename *args -->",
        "<!--\n\n**a `b\n",
        "<pre>\n*a\n</pre>",
        "<pre>\n*a\n\n_b",
        "<div>\n**a",
        "---\ntitle: *a\n---\n",
        "- <!-- *a -->",
        "a <!-- *b --> c",
        'a <span title="*b">c</span>',
    ])("leaves %j as it is", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });

    it.each([
        ["<!-- *a -->\n**b", "<!-- *a -->\n**b**"],
        ["<pre>\n*a\n</pre>\n\n_b", "<pre>\n*a\n</pre>\n\n_b_"],
        ["[a]: /x\n**b", "[a]: /x\n**b**"],
        ["**a <!-- *b -->", "**a <!-- *b -->**"],
    ])("closes %j", (text, closed) => {
        expect(closePartialMarkdown(text)).toBe(closed);
    });
});

describe("closePartialMarkdown of indented code in lists and quotes", () => {
    it.each([
        "- item\n\n      code **x",
        "1. a\n\n          ```\n",
        "- a\n  - b\n\n        **x",
        ">     quoted code **x\n> y\n",
        ">     quoted code **x",
        "> a\n>\n>     **x",
        "-     code **x",
        "# A\n    **x",
    ])("leaves %j as it is", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });

    it.each([
        ["- item\n\n  text **x", "- item\n\n  text **x**"],
        ["- item\n\n    text **x", "- item\n\n    text **x**"],
        ["- a\n  - b\n\n    **x", "- a\n  - b\n\n    **x**"],
        ["- a\n\nb\n\n    ```", "- a\n\nb\n\n    ```"],
        [">     code\n> **y", ">     code\n> **y**"],
        ["> a\n>\n> **x", "> a\n>\n> **x**"],
    ])("closes %j", (text, closed) => {
        expect(closePartialMarkdown(text)).toBe(closed);
    });
});

describe("closePartialMarkdown of a heading", () => {
    it.each([
        ["Using f(*args)\n---", "Using f(*args)*\n---"],
        ["> **a\n> ===\n", "> **a**\n> ===\n"],
        ["# **a #", "# **a** #"],
    ])("closes %j before what ends the heading", (text, closed) => {
        expect(closePartialMarkdown(text)).toBe(closed);
    });
});

describe("closePartialMarkdown of www addresses", () => {
    it.each(["see www.x.com/**a", "see www.x.com/~~a"])(
        "leaves %j as written",
        (text) => {
            expect(closePartialMarkdown(text)).toBe(text);
        },
    );
});

describe("closePartialMarkdown of fences in lists and quotes", () => {
    it.each([
        [
            "10. Run it:\n\n    > ```sh\n    > npm test",
            "10. Run it:\n\n    > ```sh\n    > npm test\n    > ```",
        ],
        [
            "- a\n  - b\n\n    > ```py\n    > x = 1",
            "- a\n  - b\n\n    > ```py\n    > x = 1\n    > ```",
        ],
        ["- - ```py\n    x = 1", "- - ```py\n    x = 1\n    ```"],
        ["- > ```py\n  > x = 1", "- > ```py\n  > x = 1\n  > ```"],
        ["> - ```\n>   a\n>   ``", "> - ```\n>   a\n>   ```"],
        ["- ```\n  x\ny **b", "- ```\n  x\ny **b**"],
    ])("closes %j", (text, closed) => {
        expect(closePartialMarkdown(text)).toBe(closed);
    });

    it.each([
        "- a\n  - b\n\n    > ~~~\n    > _z\n    > ~~~",
        "- > ```py\n  > x = 1\n  > ```",
        "- item\n\n      code\ntext\n\n    a_ = _b",
    ])("leaves %j as it is", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });
});

// Each container as the marks of its first line and of the lines after it.
const containers = [
    ["- ", "  "],
    ["1. ", "   "],
    ["10. ", "    "],
    ["> ", "> "],
] as const;
const nestings = [
    [],
    ...containers.map((one) => [one]),
    ...containers.flatMap((one) => containers.map((two) => [one, two])),
    ...containers.flatMap((one) =>
        containers.flatMap((two) =>
            containers.map((three) => [one, two, three]),
        ),
    ),
];

/** A fence with code, inside the containers, on the marker line or below. */
function writeFence(
    nesting: (typeof nestings)[number],
    marker: string,
    isBelowText: boolean,
): string {
    const first = nesting.map(([mark]) => mark).join("");
    const rest = nesting.map(([, mark]) => mark).join("");
    const lines = [marker, "a **b", "_c [d](e", marker].map(
        (line) => rest + line,
    );
    if (isBelowText) lines.unshift(`${first}Run:`, rest.trimEnd());
    else lines[0] = first + marker;

    return lines.join("\n");
}

/** The kind, place and text of each block, and whether a fence is open. */
function readShape(markdown: string): unknown {
    const { blocks, openFence } = readMarkdownBlocks(markdown);

    return {
        blocks: blocks.map((block) => ({
            kind: block.kind,
            quoteDepth: block.quoteDepth,
            items: block.items.map(({ marker }) => marker),
            text:
                block.kind === "table"
                    ? []
                    : block.segments.map(({ text }) => text),
        })),
        isOpen: openFence !== undefined,
    };
}

describe("closePartialMarkdown against the block reader", () => {
    it.each(
        ["```", "~~~~"].flatMap((marker) =>
            [false, true].map((isBelowText) => ({ marker, isBelowText })),
        ),
    )("reads the fences of $marker as it does", ({ marker, isBelowText }) => {
        for (const nesting of nestings) {
            const whole = writeFence(nesting, marker, isBelowText);
            const open = whole.slice(0, whole.lastIndexOf("\n"));

            expect(closePartialMarkdown(whole)).toBe(whole);
            expect(readShape(closePartialMarkdown(open))).toStrictEqual(
                readShape(whole),
            );
            for (let end = 0; end <= whole.length; end += 1) {
                const closed = closePartialMarkdown(whole.slice(0, end));

                expect(readMarkdownBlocks(closed).openFence).toBeUndefined();
            }
        }
    });

    it.each([
        ["这是**", "这是"],
        ["这是~~", "这是"],
        ["これは*", "これは"],
        ["コーヒー***", "コーヒー"],
        ["这是**重", "这是**重**"],
        ["这是**重**", "这是**重**"],
        ["好~", "好~"],
        ["中文_", "中文_"],
    ])("reads a mark after Chinese or Japanese in %j", (text, expected) => {
        expect(closePartialMarkdown(text)).toBe(expected);
    });
});

describe("closePartialMarkdown after a short comment", () => {
    it.each(["<!-->", "<!--->"])("reads %s as a whole comment", (comment) => {
        expect(closePartialMarkdown(`x ${comment} **a`)).toBe(
            `x ${comment} **a**`,
        );
    });
});

/** Finished texts in which every mark is paired. */
const finishedTexts = [
    "这是*重要*",
    "これは*大切*",
    "价格*优惠*",
    "这是*重要*。",
    "これは*大切*だ",
    "これは**大切**です",
    "这是**重要**",
    "这是~~旧的~~",
    "这是`代码`",
    "看*这里*！",
    "他说：*好的*",
    "*重要*提示",
    "**注意**：请看",
    "（*备注*）",
    "「*引用*」と言う",
    "请看[文档](https://a.cn/x)",
    "カタカナ*テスト*",
    "ひらがな*もじ*",
    "漢字**強調**、次",
    "이것은 *중요* 합니다",
    "이것은 **중요**합니다",
    "정말 *좋아요*!",
    "*한글*은 좋다",
    "값*할인*",
    "이건 `코드` 예시",
    "[문서](https://a.kr) 참고",
    "นี่คือ *สำคัญ* มาก",
    "นี่คือ**สำคัญ**",
    "ราคา*พิเศษ*",
    "ดู `โค้ด` นี้",
    "[เอกสาร](https://a.th/x)",
    "هذا *مهم* جدا",
    "هذا **مهم**.",
    "السعر: *خاص*؟",
    "انظر [الوثيقة](https://a.sa)",
    "*مرحبا*، كيف الحال؟",
    "قال «*نعم*»",
    "כאן *חשוב* מאוד",
    "यह *ज़रूरी* है",
    "This is **bold** and *italic*.",
    "an _italic_ word",
    "__strong__ text",
    "***both*** here",
    "~~old~~ new",
    "**a _b_ c**",
    "*a **b** c*",
    "(*note*)",
    '"*quoted*"',
    "**Note:** read this",
    "_[the docs](https://a.com)_",
    "__[the docs](https://a.com)__",
    "**[the docs](https://a.com)**",
    'See [the docs](https://example.com/a "Title").',
    "![a cat](https://e.com/c.png) sat",
    "See [the docs][ref].\n\n[ref]: https://example.com",
    "[a]: https://example.com\n\nUse [a] here.",
    "[logo]: /l.png\n\nSee ![logo]",
    "Visit <https://a.com/x_y> today",
    "| a | b |\n| - | - |\n| *x* | **y** |",
    "| 名前 | 値 |\n|---|---|\n| *甲* | `乙` |",
    "Run `npm test` now",
    "``a ` b`` done",
    "```js\nconst a = `x` * 2;\n```",
    "Let $x_1 * y_2$ be",
    "Math \\(a_1 + b_2\\) here",
    "- **one**\n- *two*\n- `three`",
    "1. **甲**\n2. *乙*",
    "> quote with *這個*",
    "## Heading with **重点**",
    "Setext *title*\n===",
    "Привет *мир*",
];

describe("closePartialMarkdown of finished and streamed text", () => {
    it.each(finishedTexts)("leaves %j as it is", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });

    // Code and formulas hold these characters as text.
    it.each(
        finishedTexts.filter((text) => !/[*_~`]/.test(stripMarkdown(text))),
    )("shows no mark while %j streams", (text) => {
        for (let end = 1; end < text.length; end += 1) {
            const prefix = text.slice(0, end);
            // Korean has spaces, so `값*` stays: it can be a footnote.
            if (prefix === "값*") continue;
            // One `~` stays: `좋아요~` ends a sentence.
            if (/(?<!~)~$/.test(prefix)) continue;
            expect(
                stripMarkdown(closePartialMarkdown(prefix)),
                prefix,
            ).not.toMatch(/[*_~`]/);
        }
    });

    it.each([
        ["这是*重要", "这是*重要*"],
        ["价格*优", "价格*优*"],
        ["ราคา*พิ", "ราคา*พิ*"],
        ["นี่คือ**", "นี่คือ"],
        ["_[the docs", "_the docs_"],
        ["__[the docs", "__the docs__"],
        ["snake_[0", "snake_[0"],
        ["An ![a cat]", "An "],
    ])("closes %j", (partial, expected) => {
        expect(closePartialMarkdown(partial)).toBe(expected);
    });
});

const chineseReply = `## 如何选择数据库

**注意：**这取决于你的使用场景。下面是几个要点：

1. **事务支持**：如果需要强一致性，建议使用 **PostgreSQL**。
2. **读写比例**：读多写少时，缓存的收益能达到**90%**以上。
3. **团队经验**：选择大家**“最熟悉”**的工具往往更稳妥。

这是**「重要」**的一步，请先阅读 \`README\` 中的说明。
**总结：**先做小规模测试，*不要*过早优化。
结论是**（暂定）**。
~~旧方案~~已经废弃，详见[文档](https://example.com/docs)。

| 方案 | 适用场景 |
| --- | --- |
| **A：**单机 | 小型项目 |
| B（集群） | **高并发（推荐）** |

> **提示：**备份非常重要。`;

const japaneseReply = `## セットアップの手順

**注意：**作業を始める前にバックアップを取ってください。

- **手順1：**設定ファイルを開きます。
- **手順2：**\`port\` の値を**「8080」**に変更します。
- 成功する確率は**100%**です。

これは**「重要」**な設定です。**(A)**を選ぶと自動で再起動します。
詳しくは**公式ドキュメント（英語版）**を参照してください。
*補足*ですが、古い方法は~~非推奨。~~となりました。

他にご不明な点があれば、お気軽にどうぞ！`;

const koreanReply = `## 설치 방법

**참고:**먼저 Node.js가 설치되어 있어야 합니다.

1. **의존성 설치:** \`npm install\` 명령을 실행하세요.
2. 설정 파일에서 **API(응용 프로그램 인터페이스)**를 활성화합니다.
3. 성공률은 **100%**입니다.

이것은 **"중요"**한 단계입니다. 이것은**「핵심」**입니다.
**주의**: *반드시* 저장한 뒤 다시 시작하세요.`;

describe("closePartialMarkdown on finished replies", () => {
    it.each([
        "**注意：**これは",
        "**100%**の確率",
        "これは**「重要」**です",
        "これは**「重要」**",
        "**(A)**を選ぶ",
        "**Note:**this is it",
        "**a.**b then **c** d",
        "_Note:_this",
        "~~x.~~y",
        "这是**（重要）**。",
        "**/api/users (GET)**",
        "**/help**コマンドを使います",
        "**/tmp**폴더",
        "*/etc*に保存",
        "**/設定**API",
        "运行 **/*.ts 文件和**重要**内容",
        "使用**/help**命令",
        "**/api/users:**",
        "- **/login (POST)**: signs in",
        "**/usr/bin (system)**",
        "*/tmp (scratch)*",
        "_/api (v1)_",
        "~~/old/path (gone)~~",
        "**admin@example.com:**",
        "**me@a.co (x)**: hi",
        "_dev@x.io (lead)_",
        "**/api/users** and **/api (x)**",
        "_src/*_",
        "Delete file.*, then stop.",
        "use src/**, then",
        "和/**（重要）**",
        "*./a.ts is new*",
        "**https://a.io**।",
        "[a](<x(y>) done",
        "**file.***: done",
    ])("returns %j unchanged", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });

    it.each([
        ["Chinese", chineseReply],
        ["Japanese", japaneseReply],
        ["Korean", koreanReply],
    ])("leaves each line of a %s reply as it is", (_, reply) => {
        const lines = reply.split("\n");
        for (let count = 1; count <= lines.length; count += 1) {
            const prefix = lines.slice(0, count).join("\n");
            expect(closePartialMarkdown(prefix)).toBe(prefix);
            expect(closePartialMarkdown(`${prefix}\n`)).toBe(`${prefix}\n`);
        }
    });

    it.each([
        ["**注意：**これは**重", "**注意：**これは**重**"],
        ["これは**「重要」**です。**次", "これは**「重要」**です。**次**"],
        ["见（**重要", "见（**重要**"],
        ["[a](<x)y>) **b", "[a](<x)y>) **b**"],
        ["[a](<x(y", "a"],
        ["[a](<x>", "a"],
    ])("still closes %j", (partial, expected) => {
        expect(closePartialMarkdown(partial)).toBe(expected);
    });
});

describe("closePartialMarkdown of a lone - or = under a paragraph", () => {
    it.each([
        ["Items:\n-", "Items:\n"],
        ["Items:\n- ", "Items:\n"],
        ["Items:\r\n-", "Items:\r\n"],
        ["Total\n=", "Total\n"],
        ["a\n\n**Items:\n-", "a\n\n**Items:**\n"],
        ["> Items:\n> -", "> Items:\n> "],
        ["- Items:\n  -", "- Items:\n  "],
    ])("removes it from %j", (partial, expected) => {
        expect(closePartialMarkdown(partial)).toBe(expected);
        expect(closePartialMarkdown(expected)).toBe(expected);
    });

    it.each([
        "Items:\n--",
        "Items:\n==",
        "Items:\n-\n",
        "Items:\n-\n\nNext",
        "Items:\n\n-",
        "- a\n-",
        "# Items\n-",
        "a -",
        "a\nb =",
        "-",
    ])("keeps %j", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });
});

describe("closePartialMarkdown of an image, a cell or an address cut off", () => {
    it.each([
        ["See ![the `npm", "See "],
        ["- ![`a", "- "],
        ["**a ![b `c", "**a** "],
        ["# ***", "# "],
        ["~~old ~", "~~old~~ "],
        ["about ~", "about ~"],
        ["| **a \\| b", "| **a \\| b**"],
        ['See [a](x "b) c', "See a"],
        ['See [a](x "b (c) d") **e', 'See [a](x "b (c) d") **e**'],
        ["See [a](<b) c", "See a"],
        ["[a](<b\\>c) d", "a"],
        ["See [a](b\\) c", "See a"],
    ])("closes %j", (partial, expected) => {
        expect(closePartialMarkdown(partial)).toBe(expected);
    });

    it.each(["**/help**를 입력", "**/help**を実行"])(
        "keeps the bold path of %j",
        (text) => {
            expect(closePartialMarkdown(text)).toBe(text);
        },
    );

    it.each([
        ["![a] text", "![a] text"],
        ["[x](a'b) **c", "[x](a'b) **c**"],
        ["v2**bold", "v2**bold**"],
        ["```\na\n     `", "```\na\n     `\n```"],
        ["```\na\n``\n", "```\na\n``\n```"],
    ])("closes %j", (text, closed) => {
        expect(closePartialMarkdown(text)).toBe(closed);
    });
});

describe("closePartialMarkdown of bold inside italic without spaces", () => {
    it.each([
        "*foo**bar**baz*",
        "*這是**重要**`code`*",
        "- *see the config**uration**(s)*",
    ])("keeps %j", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });

    it.each([
        ["*foo**bar", "*foo**bar***"],
        ["*foo**bar*", "*foo**bar***"],
        ["说**重*", "说**重**"],
    ])("closes %j", (text, closed) => {
        expect(closePartialMarkdown(text)).toBe(closed);
    });
});

describe("closePartialMarkdown of a lone mark in the text of a link", () => {
    it.each([
        "_Set the [type_](u)_",
        "**Our [policy**](/p 'a') and [b**](<c d>)**",
        "***a [b*](u) c***",
        "~~a ![b~~](u)~~",
        "[*c**](u)**重**",
        "は**「a [b**](u)」**です",
        "[ref]: /u\n\n_a [b_][ref] c_",
        "[b_]: /u\n\n_a [b_][] c_",
        "[b_]: /u\n\n_a [b_] c_",
    ])("keeps %j", (text) => {
        expect(closePartialMarkdown(text)).toBe(text);
    });

    it.each([
        ["_Set the [type_](u) arg", "_Set the [type_](u) arg_"],
        ["**a [b*](u) *c", "**a [b*](u) *c***"],
        // A mark that opens in the text ends with it.
        ["_a [**b](u) c", "_a [**b](u) c_"],
        ["[r]: /u\n\n_a [b_][r] c", "[r]: /u\n\n_a [b_][r] c_"],
        ["[b_]: /u\n\n_a [b_][] c", "[b_]: /u\n\n_a [b_][] c_"],
        ["[b_]: /u\n\n_a [b_] c", "[b_]: /u\n\n_a [b_] c_"],
        // Brackets that are no link let marks through.
        ["_a [b_] c", "_a [b_] c"],
        ["_a [b_][x] c", "_a [b_][x] c"],
        ["_a [b_](c d) e", "_a [b_](c d) e"],
    ])("closes %j", (text, closed) => {
        expect(closePartialMarkdown(text)).toBe(closed);
    });
});
