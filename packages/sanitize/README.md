> **Not yet audited. Do not use it to protect production systems until an outside security audit is complete.** The audit must also cover [`@sgx4u/string/html-parser`](../string/src/parse-html-fragment/parse-html-fragment.md), because the parser decides what is a tag, an attribute, and a URL. This package is marked `"private": true`, so promoting `develop` will not publish it. Changesets start with the first public release.

<div align="center">
    <a href="https://github.com/sgx4u/toolkit">
        <img src="https://github.com/sgx4u/toolkit/blob/develop/logo.svg?raw=true" width="75" alt="SGX4U" />
    </a>

<h1 align="center">🌟 @sgx4u/sanitize 🌟</h1>

<h3 align="center">Removes everything but an allowlist from untrusted HTML, without a DOM.</h3>

<p align="center">
    <a href="../../.github/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=develop&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="../../README.md">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/sanitize` removes everything but a strict allowlist from untrusted HTML, without a DOM, so it can run on Workers, Deno, Bun, Node, and browsers. Config names follow the native Sanitizer API, plus `allowedURLSchemes`.

`sanitizeHTML` parses the input with `@sgx4u/string/html-parser` and writes the output from the parsed tree, so the input is never echoed. Text and attribute values are escaped, U+0000 and lone surrogates are written as U+FFFD, every attribute is double-quoted, and every element is closed, so sanitizing the output again returns it unchanged, including when the config unwraps elements. `createSanitizer` validates a config and returns `{ config, sanitizeHTML }`.

The default policy keeps a small set of typographic and structural elements. There is no `class`, `id`, `style`, `on*`, or `data-*` by default. Unknown elements are dropped with their subtree, unless the config lists them in `replaceWithChildrenElements`. `script`, `style`, `iframe`, `object`, `embed`, `svg`, `math`, `html`, `head`, `body`, `fencedframe`, `portal`, and the rest of the always-removed list cannot be allowed or unwrapped; `createSanitizer` throws `RangeError` if a config names one of them. URL-bearing attributes, including each `srcset` candidate and each `ping` URL, only keep `http`, `https`, `mailto`, and relative URLs. A rejected URL drops the attribute, not the element. One rejected `srcset` candidate or `ping` URL drops the whole attribute. When `target` is kept, `rel="noopener noreferrer"` is always written, merged with any allowed existing `rel` tokens.

Experimental (`0.x`). Breaking changes may land in minor versions until 1.0.0.

The parameter list for every export is in [FUNCTIONS.md](./FUNCTIONS.md).

<br />

<h2 id="installation">📥 Installation</h2>

The package is private and is not on npm. Import it from this workspace after an outside audit, when a later pull request marks it public. Changesets start with the first public release.

Requires Node `>=22.12`. It ships ESM (`import`) and CommonJS (`require`). Its one runtime dependency is `@sgx4u/string`, for `parseHTMLFragment`, `escapeHTML`, and `getHTMLAttributeURLScheme`. The parser is most of the bundle size.

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    createSanitizer,
    defaultSanitizerConfig,
    sanitizeHTML,
} from "@sgx4u/sanitize";

sanitizeHTML('<p onclick="x()">Hi<script>alert(1)</script></p>');
// "<p>Hi</p>"

sanitizeHTML('<a href="javascript:alert(1)" title="t">x</a>');
// '<a title="t">x</a>'

const httpsOnly = createSanitizer({
    ...defaultSanitizerConfig,
    allowedURLSchemes: ["https"],
});
httpsOnly.sanitizeHTML('<a href="http://example.com">x</a>');
// "<a>x</a>"

const docs = createSanitizer({
    elements: ["p", "h2", { name: "a", attributes: ["href"] }],
    attributes: ["id"],
    replaceWithChildrenElements: ["div", "span"],
    allowedURLSchemes: ["https", "tel"],
});
docs.sanitizeHTML(
    '<div><h2 id="intro">Hi</h2><p id="cookie">Call <a href="tel:+15550100">us</a></p></div>',
);
// '<h2 id="user-content-intro">Hi</h2><p id="user-content-cookie">Call <a href="tel:+15550100">us</a></p>'

createSanitizer({
    ...defaultSanitizerConfig,
    attributes: [...defaultSanitizerConfig.attributes, "class"],
}).config.needsDomClobberingDenylist;
// false

createSanitizer({ attributes: ["id"] }).config.needsDomClobberingDenylist;
// true
```

<br />

<h2 id="functions">📘 Functions</h2>

- [`sanitizeHTML`](./src/sanitize-html/sanitize-html.md) Returns HTML with everything outside the default allowlist removed.
- [`createSanitizer`](./src/create-sanitizer/create-sanitizer.md) Returns a sanitizer that holds a validated, frozen policy and a `sanitizeHTML` method that applies it.
- `defaultSanitizerConfig` The frozen default allowlist. Spread it and replace a field; `createSanitizer` still validates the result.

<br />

<h2 id="limits">🚧 What this package does not do</h2>

It does not allow SVG or MathML, sanitize CSS, honour `srcdoc`, ship a DOM-based browser path or `setHTML` wrapper, integrate Trusted Types, or minify or pretty-print markup. Event-handler attributes, `style`, and `srcdoc` cannot be allowed. `javascript`, `vbscript`, and `data` cannot be added to `allowedURLSchemes`. Other schemes such as `blob`, `file`, and `jar` are accepted if listed. A `blob:` URL the app creates from user content can host attacker HTML at the app's own origin, and `file:` can point at local files, so only allow those schemes when the app has a reason to.

`id` and `name` are off by default. When a config allows them, kept values are prefixed with `user-content-` so they cannot clobber `window`, `document`, or a page's own globals. A custom `idPrefix` must start with a letter, contain only ASCII letters, digits, hyphens, and underscores, end with a hyphen or underscore, and be well-formed with no control characters, so a short prefix such as `"co"` cannot leave `id="config"` unprefixed. A value that already starts with the prefix is left unchanged. Set `idPrefix: false` to turn the prefix off; the built-in denylist then drops exact names such as `cookie` or `location`, but it cannot protect app globals. Same-document `#fragment` hrefs, `for`, `headers`, and ARIA IDREF attributes are rewritten to match when `id` or `name` is allowed, so a `href="#intro"` still points at the prefixed id. Hash routes (`#/route`) and text fragments (`#:~:text=`) are left unchanged. `form` and `list` are not rewritten: the elements that use them are always removed. Other id-pointing attributes such as `itemref` and `anchor` are also left as written, so they can still point at a host-page id. Rewriting a long IDREF list grows the output by the prefix on every token; that is linear, but callers should still cap input size, for example at 1 MB.

Serve the output as UTF-8 with an explicit charset. Fullwidth characters such as `＜` and UTF-7 sequences such as `+ADw-script+AD4-` are kept as text. No current browser parses those as markup when the page is UTF-8, but a later NFKC or NFKD step can turn fullwidth delimiters into real `<` and `>`, and a client that still sniffed UTF-7 could treat `+ADw-` as `<`. Do not Unicode-normalize the output after sanitizing.

Comments stay off by default. When `comments` is `true`, a kept comment can contain text such as `<script>…</script>` or `</textarea>`, which is only a problem if the output is then embedded inside a raw-text element. Legacy IE 5 to 9 would also execute a kept `<!--[if IE]>` conditional comment.

The parser has no adoption agency, foster parenting, implied `tbody`, or the SVG and MathML breakout rules a browser uses, so a browser may re-nest the output, such as moving text that sits directly in a `table`. Safety comes from the output grammar: every node is already allowed and escaped, so a different tree can change layout, not what runs. A parse5 differential test walks sanitized output through parse5 (a devDependency, not a runtime one) and checks that the tree has no disallowed elements, attributes, or URL schemes, that sanitizing the output again leaves it unchanged, and that sanitizing parse5's serialization stays safe. Input-side trees may still differ.

Elements nested deeper than 512 levels are dropped, including their text, as `parseHTMLFragment` does. There is no input size cap. Callers should cap the input, for example at 1 MB.

`sanitizeHTML` throws `TypeError` when `html` is not a string. `createSanitizer` throws `TypeError` when `config` is not an object, a field has the wrong type, or a key is unknown. It throws `RangeError` when a name is malformed, a forbidden element, attribute, or scheme is requested, or two fields conflict.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](../../LICENSE) © 2026 Subhajit Ghosh
