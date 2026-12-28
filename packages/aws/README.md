<div align="center">
<h1 align="center">⚙️ @sgx4u/aws ⚙️</h1>

<h3 align="center">Signs AWS and S3-compatible requests, presigned URLs, browser uploads and CloudFront access, and reads AWS event streams and converts DynamoDB items, without the AWS SDK.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/aws` signs requests to AWS and to S3-compatible services such as Cloudflare R2 and MinIO with Signature Version 4. You send them yourself, with `fetch`. It also signs CloudFront URLs and cookies, reads the binary event stream in which Amazon Bedrock streams a reply, and converts DynamoDB items to and from their typed JSON. It runs on any runtime with Web Crypto, and depends only on other `@sgx4u` packages.

**It is not an SDK.** It does not send or retry requests, look for credentials, offer service clients or read XML answers. It does not do SigV4a, chunked streaming signatures, S3 Express sessions or SigV2, and it does not check signatures.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/aws       # pnpm
npm install @sgx4u/aws    # npm
yarn add @sgx4u/aws       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="usage">💡 Usage</h2>

```ts
import {
    formatS3ObjectUrl,
    presignAwsUrl,
    presignS3Post,
    signAwsRequest,
} from "@sgx4u/aws";

const scope = {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    sessionToken: process.env.AWS_SESSION_TOKEN,
    region: "us-east-1",
};
const endpoint = "https://s3.us-east-1.amazonaws.com";

const url = formatS3ObjectUrl({ endpoint, bucket: "my-files", key: "a b.png" });
// "https://s3.us-east-1.amazonaws.com/my-files/a%20b.png"

// A request you send now.
const request = await signAwsRequest({ ...scope, service: "s3", url });
await fetch(request.url, request);

// A download link that works for an hour.
const link = await presignAwsUrl({ ...scope, url, expiresIn: 3600 });

// A form a browser uploads one image with, at most 5 MB.
const form = await presignS3Post({
    ...scope,
    url: formatS3ObjectUrl({ endpoint, bucket: "my-files" }),
    bucket: "my-files",
    keyPrefix: "uploads/",
    maxBytes: 5_000_000,
    fieldPrefixes: { "Content-Type": "image/" },
});
```

In the page, add `form.fields` to a `FormData`, then each `fieldPrefixes` field, then `file` last, and post it to `form.url`:

```ts
async function upload(
    form: { url: string; fields: Record<string, string> },
    file: File,
): Promise<Response> {
    const data = new FormData();
    for (const [name, value] of Object.entries(form.fields)) {
        data.append(name, value);
    }

    data.append("Content-Type", file.type);
    data.append("file", file);

    return fetch(form.url, { method: "POST", body: data });
}
```

A request to another service is signed the same way, with that service's name:

```ts
const prompt = JSON.stringify({
    anthropic_version: "bedrock-2023-05-31",
    max_tokens: 1024,
    messages: [{ role: "user", content: "Hello" }],
});
const invoke = await signAwsRequest({
    ...scope,
    service: "bedrock",
    method: "POST",
    url: "https://bedrock-runtime.us-east-1.amazonaws.com/model/global.anthropic.claude-haiku-5-5/invoke",
    headers: { "content-type": "application/json" },
    body: prompt,
});
await fetch(invoke.url, { ...invoke, body: prompt });
```

A CloudFront URL or cookie is signed with the private key of a key pair in a
[CloudFront key group](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-trusted-signers.html),
not with your AWS credentials:

```ts
import { createCloudFrontCookies, presignCloudFrontUrl } from "@sgx4u/aws";

const key = {
    keyPairId: "K2JCJMDEHXQW5F",
    privateKey: process.env.CLOUDFRONT_PRIVATE_KEY!,
    expiresAt: Date.now() + 3_600_000,
};

// One file.
const video = await presignCloudFrontUrl({
    ...key,
    url: "https://d111111abcdef8.cloudfront.net/videos/intro.mp4",
});

// Every file under a path, as cookies you set yourself.
const cookies = await createCloudFrontCookies({
    ...key,
    resource: "https://d111111abcdef8.cloudfront.net/videos/*",
});
```

A streamed Bedrock reply arrives as binary messages:

```ts
import { createAwsEventStreamParser } from "@sgx4u/aws";

const body = JSON.stringify({
    messages: [{ role: "user", content: [{ text: "Hello" }] }],
});
const stream = await signAwsRequest({
    ...scope,
    service: "bedrock",
    method: "POST",
    url: "https://bedrock-runtime.us-east-1.amazonaws.com/model/global.anthropic.claude-haiku-5-5/converse-stream",
    headers: { "content-type": "application/json" },
    body,
});
const response = await fetch(stream.url, { ...stream, body });
// An error answer is JSON, not an event stream.
if (!response.ok) throw new Error(await response.text());

const parser = createAwsEventStreamParser();
for await (const chunk of response.body!) {
    for (const { headers, payload } of parser.feed(chunk)) {
        const text = new TextDecoder().decode(payload);
        // An error after status 200 is a message too.
        if (headers[":message-type"] !== "event") throw new Error(text);
        console.log(headers[":event-type"], text);
    }
}

parser.flush();
```

A DynamoDB item travels as typed JSON. Encode it for the request, and decode
the answer:

```ts
import { decodeDynamoDbItem, encodeDynamoDbItem } from "@sgx4u/aws";

const query = JSON.stringify({
    TableName: "products",
    Key: encodeDynamoDbItem({ id: "p1" }),
});
const read = await signAwsRequest({
    ...scope,
    service: "dynamodb",
    method: "POST",
    url: "https://dynamodb.us-east-1.amazonaws.com/",
    headers: {
        "content-type": "application/x-amz-json-1.0",
        "x-amz-target": "DynamoDB_20120810.GetItem",
    },
    body: query,
});
const answer = await fetch(read.url, { ...read, body: query });
// A failed request has no `Item` either, so check before reading it.
if (!answer.ok) throw new Error(await answer.text());
const { Item } = await answer.json();
const product = Item && decodeDynamoDbItem({ item: Item });
```

<br />

<h2 id="conventions">📏 Conventions</h2>

- **Send the returned URL.** It is the one that was signed, with its path and query encoded again.
- **Send the same body.** `signAwsRequest` returns no body: give `fetch` the one you signed.
- **Encode an object key.** In a URL, `#` starts a fragment, which is dropped, `?` starts the query, and `%` starts an encoded byte. `formatS3ObjectUrl` writes a key safely.
- **A `.` or `..` segment is gone.** Every URL parser removes it, as `fetch` does, so such a key cannot be reached. `formatS3ObjectUrl` refuses it.
- **A `+` in a query is a space**, as in a form. Write a plus as `%2B`.
- **AWS IoT Core over WebSocket.** `presignAwsUrl` signs a session token as part of the query, but the `iotdevicegateway` service expects it added after signing: leave `sessionToken` out and append `&X-Amz-Security-Token=` with the token, passed through `encodeURIComponent`, to the URL.
- **Sign again for each retry.** A signature of a request is good for a few minutes.
- **Nothing is guessed.** The service and region are arguments. The service name can differ from the host: SES (`email.…`) is `ses`, and Bedrock (`bedrock-runtime.…`) is `bedrock`.
- **DynamoDB numbers keep their value.** A whole number beyond `Number.MAX_SAFE_INTEGER` decodes to a `bigint`, which `JSON.stringify` cannot write. A fraction that a `number` would change is refused, and `numbers: "text"` gives every number as text. Encoding writes a whole number between `-1e38` and `1e38` with every digit, and an item that is not DynamoDB's typed JSON is refused when it is decoded.
- **A mistake is a `RangeError`** where it can be seen, such as a secret with a line break at its end or a header that `fetch` would send as other bytes. The signers are `async`, so their promise rejects. No message holds a secret, a token or a URL.
- **Nothing is sent or read for you.** No function makes a request or reads the environment, and no input is changed.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/FUNCTIONS.md) lists all 9 in one table; `pnpm functions` writes it and these lines.

- [`signAwsRequest`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/sign-aws-request/sign-aws-request.ts) — Signs a request to AWS or an S3-compatible service with Signature Version 4 and gives the method, URL and headers to send.
- [`presignAwsUrl`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/presign-aws-url/presign-aws-url.ts) — Writes a URL that carries its own Signature Version 4, so that it works without credentials until it expires, such as a download or upload link.
- [`presignS3Post`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/presign-s3-post/presign-s3-post.ts) — Makes the fields of a form that lets a browser upload one file to Amazon S3 without credentials, limited in key, size and field values.
- [`formatS3ObjectUrl`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/format-s3-object-url/format-s3-object-url.ts) — Writes the URL of an object, or of a bucket, in Amazon S3 or an S3-compatible service, with its key correctly encoded.
- [`presignCloudFrontUrl`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/presign-cloud-front-url/presign-cloud-front-url.ts) — Writes a CloudFront signed URL, which gives access to a private file until it expires.
- [`createCloudFrontCookies`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/create-cloud-front-cookies/create-cloud-front-cookies.ts) — Gives the names and values of CloudFront signed cookies, which open every file that matches a URL pattern until they expire.
- [`createAwsEventStreamParser`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/create-aws-event-stream-parser/create-aws-event-stream-parser.ts) — Makes a parser for the binary `application/vnd.amazon.eventstream` format, in which Amazon Bedrock streams a model reply.
- [`encodeDynamoDbItem`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/encode-dynamo-db-item/encode-dynamo-db-item.ts) — Writes a plain object as a DynamoDB item in typed JSON, such as `{ price: { N: "12" } }`, for `PutItem`, a key or expression values.
- [`decodeDynamoDbItem`](https://github.com/sgx4u/toolkit/blob/release/aws/v1/packages/aws/src/decode-dynamo-db-item/decode-dynamo-db-item.ts) — Reads a DynamoDB item in typed JSON as a plain object.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `universal`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
