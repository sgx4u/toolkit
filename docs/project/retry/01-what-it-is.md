<div align="center">
<h1 align="center">🔁 What @sgx4u/retry Is 🔁</h1>

<h3 align="center">Retries async work with backoff, honors Retry-After, and limits call rate.</h3>

<p align="center">
    <img src="https://img.shields.io/badge/CHAPTER_1/2-2563eb?style=for-the-badge&labelColor=353535" alt="Chapter 1 of 2" />
    <img src="https://img.shields.io/badge/PACKAGE-16a34a?style=for-the-badge&labelColor=353535" alt="Package" />
</p>
</div>

<br />

<h2 id="in-one-paragraph">💡 In one paragraph</h2>

`@sgx4u/retry` retries async work with backoff, honors Retry-After, and limits call rate. It is one of the typed libraries in the toolkit, and nothing is published yet.

<br />

<h2 id="what-you-can-do">🧩 What you can do with it</h2>

- Retrying
- Backoff
- Timeouts
- The limiter
- Rate-limit headers

Callers retry async work with exponential backoff, honour `Retry-After`, bound each attempt and the whole call, and limit how many calls start, with `AbortSignal` honoured throughout.

<br />

<h2 id="what-it-does-not-do">🚧 What it does not do</h2>

A token bucket or a priority queue: the limiter is a concurrency cap plus a rolling interval.

<br />

<h2 id="where-it-stands">📍 Where it stands</h2>

The package works and has tests, and it has **not** been through the toolkit's verification checklist yet. The [Next up list](../../brain/README.md#next-up) and the [module page](../../brain/modules/retry/README.md#verification) always have the exact picture.

<br />

<p align="center">
    <a href="./README.md">↑ Contents</a>
    &nbsp;&middot;&nbsp;
    <a href="./02-how-it-works.md"><b>Next: How it works →</b></a>
</p>
