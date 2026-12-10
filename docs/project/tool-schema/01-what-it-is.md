<div align="center">
<h1 align="center">🧰 What @sgx4u/tool-schema Is 🧰</h1>

<h3 align="center">Turns one JSON Schema into one a model provider will accept for tools.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_1/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 1 of 2" />
    <img src="https://img.shields.io/badge/PACKAGE-16a34a?style=for-the-badge&labelColor=353535" alt="Package" />
</p>
</div>

<br />

<h2 id="in-one-paragraph">💡 In one paragraph</h2>

`@sgx4u/tool-schema` turns a Standard JSON Schema or a plain JSON Schema into a provider-correct schema for OpenAI, Anthropic, Gemini, and MCP, and reports every lossy change. It is one of the typed libraries in the toolkit, and nothing is published yet.

<br />

<h2 id="what-you-can-do">🧩 What you can do with it</h2>

- Conversion
- Tools
- Providers and lossy changes

Callers hand one schema to `toToolSchema` or `toTool` and get JSON Schema a provider accepts for tools or structured output, plus a list of every keyword the package had to drop or rewrite.

<br />

<h2 id="what-it-does-not-do">🚧 What it does not do</h2>

Calling a provider; validating a model reply; generating TypeScript.

<br />

<h2 id="where-it-stands">📍 Where it stands</h2>

The package works and has tests, and it has **not** been through the toolkit's verification checklist yet. The [Next up list](../../brain/README.md#next-up) and the [module page](../../brain/modules/tool-schema/README.md#verification) always have the exact picture.

<br />

<p align="center">
    <a href="./README.md">↑ Contents</a>
    &nbsp;&middot;&nbsp;
    <a href="./02-how-it-works.md"><b>Next: How it works →</b></a>
</p>
