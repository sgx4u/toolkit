<div align="center">
<h1 align="center">⚙️ @sgx4u/security ⚙️</h1>

<h3 align="center">Hashes, signs and encrypts on Web Crypto, makes one-time codes and JSON Web Tokens, hashes and scores passwords, decides who may do what, and hides personal data and secrets.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/security` holds what an app needs to keep its data and its users safe, with safe defaults already chosen. It runs on Node, in browsers and on edge runtimes.

- [Hashing, signing and encryption](#hashing-signing-and-encryption): hashes and HMAC, one-time codes, signed values and tokens, webhook signatures, encryption, and password hashes to store.
- [JSON Web Tokens](#json-web-tokens): check a token of an identity provider, make one, and find the key of an issuer.
- [Password strength](#password-strength): check a password against a policy, look it up among common ones, and estimate how many guesses it takes.
- [Roles and permissions](#roles-and-permissions): describe what each role may do, and ask whether a user may do something.
- [Personal data and secrets](#personal-data-and-secrets): mask a value, take personal data and secrets out of a text, an object, a stream or a URL, and put them back.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/security       # pnpm
npm install @sgx4u/security    # npm
yarn add @sgx4u/security       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="hashing-signing-and-encryption">Hashing, signing and encryption</h2>

The cryptography an app needs from day to day: hashes and HMAC, one-time codes, signed values and tokens, webhook signatures, encryption and password hashes.

<h3 id="hashing-signing-and-encryption-usage">💡 Usage</h3>

```ts
import {
    decryptText,
    encryptText,
    hashPassword,
    verifyPassword,
    verifyWebhookSignature,
} from "@sgx4u/security";

const hash = await hashPassword({ password });
const result = await verifyPassword({ password, hash });
// { isValid: true, needsRehash: false }

const key = process.env.ENCRYPTION_KEY!; // made once by generateEncryptionKey()
const context = `user:${userId}:apiToken`;
const encrypted = await encryptText({ text: apiToken, key, context });
await decryptText({ encrypted, key, context });
// the apiToken, or undefined for a changed value, key or context

const webhook = await verifyWebhookSignature({
    body: rawBody,
    headers: request.headers,
    secret: process.env.STRIPE_WEBHOOK_SECRET!,
    format: "stripe",
});
// { isValid: true } or { isValid: false, reason: "expired" }

// A password a person types, in place of a key.
const backup = await encryptText({ text: settings, password });
await decryptText({ encrypted: backup, password });
// the settings, or undefined for a wrong password
```

<h3 id="hashing-signing-and-encryption-conventions">📏 Conventions</h3>

- **Your mistake throws, outside data does not.** A short or missing secret, an encryption key that is not 32 bytes of Base64, both or neither of a key and a password, or a number out of range is a `RangeError`. A changed token, a wrong password, the wrong key, unreadable text or a value the request left out gives `false`, `undefined` or a result with a `reason`. The exception is decryption without a key: a `password` that is `undefined` counts as not given, so `decryptText` and `decryptBytes` throw the `RangeError`. Check that the request held one first.
- **Comparisons take constant time.** Signatures, codes and password hashes are never compared with `===`.
- **Secrets have a minimum length.** 32 bytes for signed values and tokens, 10 bytes for one-time codes, exactly 32 bytes for an encryption key. HMAC takes any secret but an empty one, because another service chooses it.

<h3 id="hashing-signing-and-encryption-passwords-on-edge">🧱 Passwords on edge runtimes</h3>

`hashPassword` uses 600,000 iterations, the count the [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) gives. Some runtimes refuse it: Cloudflare Workers allows at most 100,000. There the function throws an error that says so, and it never lowers the count by itself. Pass `iterations: 100_000` to `hashPassword` and `verifyPassword` only if you accept the weaker hash. A hash made with 600,000 iterations cannot be checked on such a runtime.

Encryption with a `password` uses the same count and limit. Pass `iterations: 100_000` to `encryptText` or `encryptBytes` there. Decryption reads the count from the result, so a result made with 600,000 iterations cannot be opened there.

<h3 id="hashing-signing-and-encryption-not-here">🚫 What to use for the rest</h3>

- **Signing or verifying a JWT**, such as a token from an identity provider: use the functions of [JSON Web Tokens](#json-web-tokens). `createSignedToken` is for tokens your own app both writes and reads.
- **Judging a password** before you store it: see [Password strength](#password-strength).
- **argon2, scrypt or bcrypt:** use a library that has them; Web Crypto does not.
- **Public-key signatures and encryption:** use `crypto.subtle`, or [`jose`](https://github.com/panva/jose) for encrypted tokens.
- **Storing and rotating keys:** use your platform's secret store or a key management service.

<br />

<h2 id="json-web-tokens">JSON Web Tokens</h2>

For the tokens an identity provider, a partner or your own API sends as `Authorization: Bearer …`. Check one, make one, and find the key of an issuer that publishes its keys, such as Auth0, Clerk, Google, Microsoft Entra or Keycloak.

For a link in an email or a session that only your own app reads, `createSignedToken` of [Hashing, signing and encryption](#hashing-signing-and-encryption) is simpler.

<h3 id="json-web-tokens-usage">💡 Usage</h3>

```ts
import { createJwksKeyResolver, signJwt, verifyJwt } from "@sgx4u/security";

// Once, when the app starts. It keeps the keys between requests.
const key = createJwksKeyResolver({
    url: "https://id.example.com/.well-known/jwks.json",
});

const result = await verifyJwt({
    token, // without "Bearer "
    key,
    algorithms: ["RS256"],
    issuer: "https://id.example.com",
    audience: "my-api",
});
// { isValid: true, header, payload: { sub: "42", … } }
// { isValid: false, reason: "expired" } → answer with 401
```

A token of your own, with a shared secret of at least 32 bytes:

```ts
const token = await signJwt({
    payload: { sub: "42", aud: "my-api" },
    key: process.env.JWT_SECRET!,
    algorithm: "HS256",
    expiresIn: 900, // seconds
});

await verifyJwt({
    token,
    key: process.env.JWT_SECRET!,
    algorithms: ["HS256"],
    audience: "my-api",
});
```

A token for the API of a GitHub App, with the PEM file GitHub gives:

```ts
await signJwt({
    payload: {
        iss: process.env.GITHUB_APP_ID!,
        iat: Math.floor(Date.now() / 1000) - 60,
    },
    key: process.env.GITHUB_APP_KEY!,
    algorithm: "RS256",
    expiresIn: 540,
});
```

<h3 id="json-web-tokens-conventions">📏 Conventions</h3>

- **You name the algorithms.** A token signed with another one is refused, `none` is never accepted, and a public key is never used as a shared secret.
- **A token must expire.** One without `exp` gives `"missingExpiry"` unless you pass `allowMissingExpiry: true`.
- **A token must be for you.** One with an `aud` claim is refused unless you pass your `audience`.
- **A bad token gives a reason, your mistake throws.** A short secret, a missing key, or an `issuer` that is `undefined` because an environment variable is not set is a `RangeError`. So is a key for none of the algorithms.
- **An issuer that cannot be reached rejects.** That says nothing about the token: answer with a 5xx and not with a 401. A `status` on that error is the one the issuer gave.
- **Keys** are text, bytes, PEM (`PRIVATE KEY`, `RSA PRIVATE KEY`, `PUBLIC KEY`), a JSON Web Key or a `CryptoKey`. A secret has 32 bytes or more, an RSA key 2,048 bits or more. A PEM with `\n` written as two characters works too.
- **Units.** `expiresIn`, `clockTolerance` and the claims are in seconds, as in the token. `maximumAge`, `cooldown` and `timeout` of the resolver are in milliseconds.

<h3 id="json-web-tokens-limits">🚧 What is not here</h3>

- Encrypted tokens (JWE), detached or unencoded payloads, and tokens with several signatures. A token that needs an extension (`crit`) is refused.
- Taking a token back before it expires. Keep `expiresIn` short, or keep a list of the `jti` you no longer accept.
- The sign-in itself: no OAuth or OpenID Connect flow, no discovery document, no cookies.

<br />

<h2 id="password-strength">Password strength</h2>

Judge a password while a person chooses it: check it against a policy, list what the policy misses, look it up among common passwords, and estimate how many guesses it takes. To store the password, hash it with `hashPassword` of [Hashing, signing and encryption](#hashing-signing-and-encryption).

<h3 id="password-strength-usage">💡 Usage</h3>

```ts
import {
    getPasswordStrength,
    isCommonPassword,
    isStrongPassword,
    listPasswordIssues,
} from "@sgx4u/security";

isStrongPassword("Abcdef1!");
// true

listPasswordIssues("abcdef");
// ["minimum-length", "uppercase", "number", "symbol"]

isCommonPassword("123456");
// true

getPasswordStrength("correct horse battery staple").score;
// 4
```

<h3 id="password-strength-conventions">📏 Conventions</h3>

- **A policy is not strength.** `Password1!` meets the usual policy and is easy to guess. Use `getPasswordStrength` or `isCommonPassword` as well.
- **A high score is not a promise.** A password with a high score can still be in a leak.
- **The list is data.** `isCommonPassword` and `getPasswordStrength` bring about 35 kB (compressed) of passwords. The two policy functions bring nothing.
- **Nothing leaves the call.** The functions keep and send nothing, and every list or object they make is a separate one.

<br />

<h2 id="roles-and-permissions">Roles and permissions</h2>

Say once what each role of your app may do, then ask in every route whether this user may do this. Roles inherit from each other, a rule can depend on the record, such as "only its author", and a denial always wins.

<h3 id="roles-and-permissions-usage">💡 Usage</h3>

```ts
import { createAccessPolicy } from "@sgx4u/security";

type Context = { user: { id: string }; post: { authorId: string } };

const policy = createAccessPolicy<Context>({
    roles: {
        viewer: { allows: ["post:read", "comment:read"] },
        author: {
            inherits: ["viewer"],
            allows: [
                "post:create",
                {
                    permission: "post:update",
                    when: ({ user, post }) => post.authorId === user.id,
                },
            ],
        },
        admin: { allows: ["*"], denies: ["billing:*"] },
    },
});

policy.can({
    roles: user.roles,
    permission: "post:update",
    context: { user, post },
});
// true for the author of the post, false for another one

policy.can({ roles: ["admin"], permission: "billing:refund" });
// false
```

<h3 id="roles-and-permissions-conventions">📏 Conventions</h3>

- **No is the default.** A permission without a rule, a role the policy does not know, and a rule with `when` but no `context` all give `false`.
- **A denial wins.** It holds over every role of the user, and a role that inherits it cannot take it back. A denial with `when` also holds when the check has no `context`.
- **`*` in a rule.** At the end it stands for one or more parts: `"post:*"` covers `"post:delete"` and `"post:comment:delete"`, and not `"post"`. Elsewhere it is exactly one part: `"*:read"`.
- **Conditions do not wait.** Load the record first and pass it. A `when` that gives a promise does not count as a yes.
- **Your mistake throws.** An inherited role that does not exist, a rule such as `"po*"`, or a check of a permission with a `*` is a `RangeError`.
- **Check on the server.** The same policy can hide a button in the browser, but only the server protects the data.

<br />

<h2 id="personal-data-and-secrets">Personal data and secrets</h2>

Hide private text: mask an email address, a phone number, a card number or any text, take personal data and secrets out of a text or an object with numbered placeholders and put them back, also in a stream and with values you already know, remove API keys and tokens before a text or a URL is logged, and cut an IP address down to its network.

<h3 id="personal-data-and-secrets-usage">💡 Usage</h3>

```ts
import {
    anonymizeIpAddress,
    createValueDetector,
    maskCreditCard,
    maskEmail,
    maskPhoneNumber,
    maskString,
    redactObject,
    redactSecrets,
    redactText,
    redactUrl,
    restoreText,
} from "@sgx4u/security";

maskEmail("jane@example.com");
// "j***@example.com"

maskCreditCard("4111 1111 1111 1111");
// "**** **** **** 1111"

maskPhoneNumber("+1 202-555-0147");
// "+* ***-***-0147"

maskString({ text: "secret", unmaskedStartLength: 1 });
// "s*****"

redactSecrets("token ghp_abcdefghijklmnopqrstuvwxyz1234567890");
// "token [REDACTED]"

const { text, vault } = redactText("Mail jane@example.com from 10.0.0.1");
// text: "Mail [EMAIL_1] from [IP_ADDRESS_1]"

restoreText({ text, vault });
// "Mail jane@example.com from 10.0.0.1"

redactText({ text: "CPF 123.456.789-09", nationalIdCountries: ["BR"] }).text;
// "CPF [NATIONAL_ID_1]"

redactSecrets({ text: "DB_PASSWORD=hunter2", isFindingNamedSecrets: true });
// "DB_PASSWORD=[REDACTED]"

redactText({
    text: "Hi Jane Doe",
    detectors: [createValueDetector({ kind: "name", values: ["Jane Doe"] })],
}).text;
// "Hi [NAME_1]"

redactObject({ value: { password: "hunter2", ip: "10.0.0.1" } }).value;
// { password: "[REDACTED]", ip: "[IP_ADDRESS_1]" }

redactUrl("postgres://admin:hunter2@db.example.com/app");
// "postgres://admin:[REDACTED]@db.example.com/app"

anonymizeIpAddress("203.0.113.42");
// "203.0.113.0"
```

<h3 id="personal-data-and-secrets-conventions">📏 Conventions</h3>

- **Your own callbacks may throw.** An error thrown by your own `find` or `replacement` is not caught.
- **The card and phone masks keep the shape.** Spaces, hyphens and brackets stay, so a reader still sees a card number or a phone number. A value no longer than the part to show is masked whole.
- **Masking does not check.** A mask reshapes text. Check the format first with `@sgx4u/validate` when it matters.
- **Only secrets with a known shape or place.** `redactSecrets` finds a known prefix or mark, a fixed length, a PEM block, a URL password, the credentials of an `Authorization` header and a `Bearer` or `Basic` value. A password in plain words is not found (see the next point), and a URL password with an unencoded `/`, `?` or `#` is found only up to 256 characters on each side of the first one, and not when it starts with digits and then one of the three, or with digits, then `,` or `;` and a `name=`, or `,` or `|` and a whole email address, since that reads as a port, as in a CSV line. A password written as a variable, `${NAME}` or `$NAME`, stays. Percent-encode a password with `@` before such a mark, as in `p@ss#1`: with a `.` or `:` between them, or a `=` after the mark, part of it can stay. `redactObject` and `redactUrl` also hide what sits under a secret name such as `password`, `new_password2` or `token`; a name of your own, such as `licence`, goes in `keys` or `parameters`.
- **Named secrets are opt-in.** With `isFindingNamedSecrets` in `redactSecrets`, or the kind `"namedSecret"` in `kinds`, the value written after a secret name is hidden too, as in `DB_PASSWORD=x`, `X-API-Key: x` or `--password x`. Source code and prose have such pairs, so `token = getToken()` loses `getToken()`. Any number of spaces or tabs may stand between the name, the mark and the value. A value may stand in `"`, `'` or backticks. Without them it ends at white space, `;`, `&` or `,`; after `mnemonic` or `seed_phrase`, 12 to 25 words in a row are hidden together. A string prefix, as in `b'x'`, is read with its quote. A variable such as `${DB_PASSWORD}` stays; of one with a written default, as in `${DB_PASSWORD:-changeme}`, the default is hidden. A YAML tag such as `!!str` or an anchor before a value stays. Of a YAML block value, as in `password: |`, the indented lines are hidden. In a list, as in `"passwords": ["a", "b"]` or the `- ` lines of YAML under `passwords:`, each item is hidden; an object after a secret name, as in `secret: {"value": "x"}`, is read by its own names.
- **Finding is not a guarantee.** `redactText` finds values with a known shape, not names or street addresses. A phone number without `+` is found only for the countries in `phoneCountries`, not in text written as a date, a time, a version, an IP address, a decimal, an amount or a reference number, nor in seconds since 1970, a URL path other than a `wa.me` link, a file name such as `main.67413879.js`, digits between two colons or a run of more than 15 digits, and any `name@word` without a dot after the `@` counts as a UPI ID. A card number written without separators counts only when it starts with 2 to 6, the long fraction of a decimal such as `53.64019505283849` is no card or Aadhaar number, no number of a person or a card is looked for in a UUID or in a compact date-time such as `20241224103000`, and an IPv6 address needs at least three groups, or two with a digit, so `::1` is not found.
- **National identity numbers are asked for by country.** `redactText` finds them only for the countries in `nationalIdCountries`: BE, BG, BR, CA, CH, CL, CN, EE, ES, FI, FR, GB, IT, LT, MX, NL, NO, PL, RO, SE, TR and ZA. India and the United States have the kinds for Aadhaar and Social Security numbers. A number with a check digit is also found in one run of digits, so some other numbers pass, about one in ten where there is one check digit. A British National Insurance number has none: it is found as `AB 12 34 56 C`, or in one run only right after a label such as `NINO`. A label in an object key is not seen by `redactObject`.
- **Streams hold back a little.** `createRedactionStream` keeps the last 256 characters until more text arrives, a run of spaces and tabs counting as one, and more for a long token or a private key block. Its output is that of `redactText` within the limits its JSDoc lists: they concern tokens, key blocks and named values that run over 8,192 characters, detectors of your own and placeholders already in the text. A value of `createValueDetector` can be missed above 256.
- **A vault holds the private values.** Store it as carefully as the original text.
- **`undefined` means there is no answer.** `maskEmail` gives `undefined` for text without an address, the two number masks for text without a digit, and `anonymizeIpAddress` for text that is not an address. Do not print the original instead.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for the whole package. What differs is under each topic.

- **One entry point.** Every function is a named export, so a bundler keeps only the ones you import.
- **Nothing is mutated.** No function changes its input.
- **Web Crypto only.** No `node:crypto` and no hand-written ciphers. The functions that hash, sign, verify or encrypt are async.
- **HTTPS or localhost in a browser.** A page served over plain HTTP has no `crypto.subtle`; a function that needs it throws an error that says so.
- **Who throws.** The functions for cryptography, tokens and roles throw for a mistake in your own code and answer with a value for bad data from outside. The functions for password strength and for personal data do not throw: they take what their types say and do not check a typed argument at run time. One exception: a search of a text with a single run of millions of characters, such as spaces, can overflow the regular expression engine and throw a `RangeError`, so limit the size of text from outside.
- **Secrets stay out of messages.** No error holds a secret, a key, a password, a token or a plaintext.
- **Dependencies.** Three packages of the toolkit: [`@sgx4u/string`](https://github.com/sgx4u/toolkit/tree/production/packages/string#readme) for Base64, Base32, hex and the characters a reader sees, [`@sgx4u/validate`](https://github.com/sgx4u/toolkit/tree/production/packages/validate#readme) to confirm what a search finds, such as a card or phone number, and [`@sgx4u/http`](https://github.com/sgx4u/toolkit/tree/production/packages/http#readme) to fetch the keys of an issuer.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/FUNCTIONS.md) lists all 45 in one table; `pnpm functions` writes it and these lines.

<h3 id="hashing-signing-and-encryption-functions">Hashing, signing and encryption</h3>

<h4 id="hashing-signing-and-encryption-hashing">Hashing and HMAC</h4>

Digests and signatures for data.

- [`hashData`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/hash-data/hash-data.ts) — Hashes text or bytes with SHA-2 and writes the digest as text.
- [`signHmac`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/sign-hmac/sign-hmac.ts) — Signs data with a shared secret (HMAC, RFC 2104) and writes the signature as text.
- [`verifyHmac`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/verify-hmac/verify-hmac.ts) — Tells whether a signature is the HMAC of the data under the secret.
- [`isEqualConstantTime`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/is-equal-constant-time/is-equal-constant-time.ts) — Compares two texts or byte arrays in a time that does not show where they differ.

<h4 id="hashing-signing-and-encryption-one-time-passwords">One-time passwords</h4>

Two-factor sign-in with an authenticator app.

- [`createOneTimePasswordSecret`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/create-one-time-password-secret/create-one-time-password-secret.ts) — Creates a random secret for an authenticator app, as 32 Base32 characters.
- [`formatOneTimePasswordUri`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/format-one-time-password-uri/format-one-time-password-uri.ts) — Writes the `otpauth://` URI an authenticator app reads from a QR code.
- [`getTotpCode`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/get-totp-code/get-totp-code.ts) — Gives the time-based one-time code (TOTP, RFC 6238) of a moment.
- [`verifyTotpCode`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/verify-totp-code/verify-totp-code.ts) — Checks a time-based one-time code and says which time step it belongs to.
- [`getHotpCode`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/get-hotp-code/get-hotp-code.ts) — Gives the counter-based one-time code (HOTP, RFC 4226).
- [`createRecoveryCodes`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/create-recovery-codes/create-recovery-codes.ts) — Creates single-use recovery codes, for a person who has lost the device that makes their one-time codes.

<h4 id="hashing-signing-and-encryption-signed-values">Signed values, tokens and webhooks</h4>

Data that must come back unchanged, and requests that must come from the sender.

`signValue` and `createSignedToken` take an optional `context`, what the signature is for, such as `"password-reset"` or `"user:42"`. It is not part of the result, and `verifySignedValue` and `verifySignedToken` need the same text, so one kind of link cannot pass as another when they share a secret. An empty `context` is the same as none.

- [`signValue`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/sign-value/sign-value.ts) — Signs a text, for a cookie or a link that must come back unchanged.
- [`verifySignedValue`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/verify-signed-value/verify-signed-value.ts) — Gives the value of a signed text when its signature is right.
- [`createSignedToken`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/create-signed-token/create-signed-token.ts) — Creates a token that carries JSON data, expires, and cannot be changed, for a link in an email or a short session.
- [`verifySignedToken`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/verify-signed-token/verify-signed-token.ts) — Checks a signed token and gives its data.
- [`signWebhook`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/sign-webhook/sign-webhook.ts) — Signs a webhook your app sends, and gives the headers to send with it.
- [`verifyWebhookSignature`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/verify-webhook-signature/verify-webhook-signature.ts) — Checks that a webhook was sent by someone who knows the signing secret.

<h4 id="hashing-signing-and-encryption-encryption">Encryption</h4>

AES-256-GCM with a random nonce, under a key you keep or a password a person types.

Each of the four functions takes a `key` or a `password`. A key is fast and suits values your app stores. A password suits a backup file, a locked note or a shared link: the result holds its own salt and iteration count, so the password alone opens it. Every call with a password derives a key with PBKDF2, which is slow on purpose, and anyone who has the result can guess at the password offline.

- [`generateEncryptionKey`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/generate-encryption-key/generate-encryption-key.ts) — Creates a random AES-256 key as 43 characters of URL-safe Base64, ready for an environment variable.
- [`encryptText`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/encrypt-text/encrypt-text.ts) — Encrypts a text with AES-256-GCM into one string, such as for a database column.
- [`decryptText`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/decrypt-text/decrypt-text.ts) — Gives back the text `encryptText` encrypted.
- [`encryptBytes`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/encrypt-bytes/encrypt-bytes.ts) — Encrypts bytes with AES-256-GCM, such as a file before it is stored.
- [`decryptBytes`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/decrypt-bytes/decrypt-bytes.ts) — Gives back the bytes `encryptBytes` encrypted.

<h4 id="hashing-signing-and-encryption-passwords">Passwords</h4>

PBKDF2-SHA-256 hashes that carry their own settings.

- [`hashPassword`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/hash-password/hash-password.ts) — Hashes a password with PBKDF2-SHA-256 into one string to store.
- [`verifyPassword`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/verify-password/verify-password.ts) — Checks a password against a string `hashPassword` returned.

<h3 id="json-web-tokens-functions">JSON Web Tokens</h3>

- [`verifyJwt`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/verify-jwt/verify-jwt.ts) — Checks a JSON Web Token (JWT, RFC 7519) and gives its claims.
- [`createJwksKeyResolver`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/create-jwks-key-resolver/create-jwks-key-resolver.ts) — Creates the `key` of `verifyJwt` for an issuer that publishes its keys, such as Auth0, Clerk, Google, Microsoft Entra or Keycloak.
- [`signJwt`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/sign-jwt/sign-jwt.ts) — Creates a signed JSON Web Token (JWT, RFC 7519) that expires.
- [`decodeJwt`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/decode-jwt/decode-jwt.ts) — Reads the header and the claims of a JSON Web Token without verifying it.

<h3 id="password-strength-functions">Password strength</h3>

<h4 id="password-strength-policy">Policy</h4>

Check the rules a form states.

- [`isStrongPassword`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/is-strong-password/is-strong-password.ts) — Reports whether the text meets a password policy.
- [`listPasswordIssues`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/list-password-issues/list-password-issues.ts) — Lists the password-policy rules the text fails.

<h4 id="password-strength-guessing">Guessing</h4>

See how easy a password is to guess.

- [`isCommonPassword`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/is-common-password/is-common-password.ts) — Reports whether text is one of the most common passwords.
- [`getPasswordStrength`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/get-password-strength/get-password-strength.ts) — Estimates how many guesses a password takes.

<h3 id="roles-and-permissions-functions">Roles and permissions</h3>

Decide who may do what.

- [`createAccessPolicy`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/create-access-policy/create-access-policy.ts) — Creates the rules of who may do what, from the roles of an app.

<h3 id="personal-data-and-secrets-functions">Personal data and secrets</h3>

<h4 id="personal-data-and-secrets-mask">Mask</h4>

Hide part of a value and keep its shape.

- [`maskString`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/mask-string/mask-string.ts) — Replaces the middle of `text` with a mask character.
- [`maskEmail`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/mask-email/mask-email.ts) — Masks the local part of an email address.
- [`maskCreditCard`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/mask-credit-card/mask-credit-card.ts) — Masks the digits of a card number and keeps separators in place.
- [`maskPhoneNumber`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/mask-phone-number/mask-phone-number.ts) — Masks the digits of a phone number and keeps separators in place.
- [`anonymizeIpAddress`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/anonymize-ip-address/anonymize-ip-address.ts) — Sets the host bits of an IP address to zero, so that it names a network and not one user.

<h4 id="personal-data-and-secrets-secrets">Redact</h4>

Take personal data and secrets out of a longer text, and put them back.

- [`redactText`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/redact-text/redact-text.ts) — Replaces personal data and secrets in text with placeholders that `restoreText` can turn back.
- [`createValueDetector`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/create-value-detector/create-value-detector.ts) — Makes a detector that finds values you already know, such as a customer's name or your own secrets, for `redactText`, `redactObject` and `createRedactionStream`.
- [`restoreText`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/restore-text/restore-text.ts) — Puts the original values back where their placeholders stand.
- [`createRedactionStream`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/create-redaction-stream/create-redaction-stream.ts) — Creates a `TransformStream` that redacts text as it flows, also a value split across chunks.
- [`createRestorationStream`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/create-restoration-stream/create-restoration-stream.ts) — Creates a `TransformStream` that puts values back in streamed text, such as a model's reply, also where a placeholder is split across chunks.
- [`redactSecrets`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/redact-secrets/redact-secrets.ts) — Replaces API keys, tokens and private keys in text before it is logged or sent to a model.
- [`redactUrl`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/redact-url/redact-url.ts) — Hides the password and the secret parameters of a URL before it is logged or reported.
- [`redactObject`](https://github.com/sgx4u/toolkit/blob/release/security/v1/packages/security/src/redact-object/redact-object.ts) — Copies an object, such as a request or an error, with its secrets and personal data hidden, before it is logged or sent to a model.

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
