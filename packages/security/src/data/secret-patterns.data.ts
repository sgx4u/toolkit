import type { SecretKindType } from "../redact-secrets/redact-secrets.type.js";
import { atStart } from "../utils/boundary.util.js";

/**
 * Shape patterns that identify a secret by a known prefix, a fixed length or
 * a PEM block. Keyword-and-entropy rules are left out, so ordinary text is
 * not changed.
 *
 * Source: the default config of gitleaks
 * (https://github.com/gitleaks/gitleaks/blob/master/config/gitleaks.toml).
 *
 * MIT License
 *
 * Copyright (c) 2019 Zachary Rice
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 *
 * The JWT payload may be as short as 12 characters, shorter than the
 * gitleaks rule allows, so a small payload such as {"sub":"1"} is found.
 *
 * Discord bot tokens are not a shape rule in that config. A token has three
 * parts, and the first is Base64 of the numeric user ID
 * (https://docs.discord.com/developers/reference#authentication), so only
 * Base64 of 15 or more digits is taken: each group of four starts with `M`,
 * `N` or `O`, then `D`, `T`, `j` or `z`. A SendGrid key is `SG.`, 22
 * characters, a dot and 43 characters. A JSON Web Token header is a JSON
 * object whose name starts with a letter, so it starts with `eyJ`, or `eyA`
 * with a space before the name. The keys after `AQ.` and `ya29.` are random,
 * and one without a digit is read as a property name of code.
 *
 * The shapes of Linear, Databricks, DigitalOcean, Hugging Face and Notion
 * `ntn_` keys are those of the gitleaks config above. The shapes of Google
 * OAuth secrets and tokens and of Telegram bot tokens are those of the Nosey
 * Parker rules (https://github.com/praetorian-inc/noseyparker), Copyright 2022
 * Praetorian Security, Inc., under the Apache License, Version 2.0
 * (https://www.apache.org/licenses/LICENSE-2.0).
 *
 * The shapes of Vault, Grafana, Atlassian, Postman, Sentry, New Relic,
 * Perplexity, Doppler, RubyGems, PlanetScale, Terraform Cloud and Azure client
 * secrets are those of the gitleaks config above. The shape of Docker Hub
 * tokens is that of the Nosey Parker rules. The prefixes and lengths of
 * Replicate and Figma tokens are those TruffleHog
 * (https://github.com/trufflesecurity/trufflehog) looks for.
 *
 * A GitHub refresh token, `ghr_`, is longer than the other GitHub tokens, so
 * 36 to 255 characters are taken, as TruffleHog does.
 *
 * The rest follow the provider's own documentation. These show a whole key or
 * the URL layout:
 * OpenRouter (https://openrouter.ai/docs/api/api-reference/api-keys/create-keys),
 * Resend (https://resend.com/docs/api-reference/api-keys/create-api-key) and
 * Discord webhooks (https://docs.discord.com/developers/resources/webhook).
 * For these only the prefix is taken and the length range is wide:
 * Groq (https://console.groq.com/docs/production-readiness/security-onboarding),
 * Vercel (https://vercel.com/changelog/new-token-formats-and-secret-scanning),
 * xAI (https://docs.x.ai/docs/management-api/auth),
 * Supabase (https://supabase.com/docs/guides/platform/personal-access-tokens),
 * Notion `secret_` (https://developers.notion.com/page/changelog), Stripe
 * webhook secrets (`whsec_`) and Anthropic OAuth tokens (`sk-ant-oat01-`).
 *
 * The shape of long-lived Amazon Bedrock API keys and the marker of
 * short-lived ones are those of the gitleaks config above. A short-lived key
 * has no fixed length, so the whole Base64 run after the marker is taken.
 * Cloudflare documents the prefixes `cfk_`, `cfut_` and `cfat_`, 40
 * characters and a checksum of no stated length
 * (https://developers.cloudflare.com/fundamentals/api/get-started/token-formats/).
 * Google says new AI Studio keys are auth keys
 * (https://aistudio.google.com/docs/api-key) and, in its developer forum,
 * that they start with `AQ.`
 * (https://discuss.ai.google.dev/t/gemini-api-key-start-from-aq/171575). No
 * length is published, so at least 40 characters are required.
 *
 * `Authorization` values follow RFC 7235, `Basic` RFC 7617 and URL user
 * information RFC 3986.
 */

// What reads as a port after the `:` of a URL: digits, then a `name=` or a
// whole email address after a list separator, an escaped line break or a CJK
// mark.
const port =
    "\\d{1,5}(?:[,;][\\w.-]{0,64}=|[,|][\\w.+-]{1,64}(?:@|%40)[\\w-]{1,63}\\.[\\w-]|\\\\[nrt]|%(?:0[9ADad]|20)|[\\x85\\u3001-\\u303f\\uff01-\\uff65])";

/** Whether what follows the `:` of a URL is a port and not a password. */
export const portAhead: RegExp = /* @__PURE__ */ (() =>
    new RegExp(`^${port}`))();

/**
 * Patterns in match order. `findSecrets` settles matches that overlap.
 *
 * Each expression is global and linear: a prefix, a run, or a delimiter
 * pair. A run that can start again inside itself has a longest length, so a
 * JSON Web Token header over 4,096 characters is not found.
 */
export const secretPatterns: readonly SecretPatternType[] =
    /* @__PURE__ */ listSecretPatterns();

/** One secret kind and the linear expression that finds it. */
export type SecretPatternType = {
    kind: SecretKindType;
    /**
     * With a capture group, only the group is the secret, and it ends the
     * match.
     */
    expression: RegExp;
    /** Text that every match holds. A text without it is not searched. */
    needs?: string;
    /** Says whether a match is a secret, when the shape alone cannot. */
    isSecret?: (secret: string) => boolean;
};

/** Builds the patterns, in the order they are tried. */
function listSecretPatterns(): SecretPatternType[] {
    return [
        {
            kind: "github",
            expression: atStart(
                /(?:gh[opsu]_[0-9a-zA-Z]{36}|ghr_[0-9a-zA-Z]{36,255})(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "github",
            expression: atStart(/github_pat_\w{82}(?![A-Za-z0-9])/g),
        },
        {
            kind: "gitlab",
            expression: atStart(/glpat-[\w-]{20}(?![A-Za-z0-9])/g),
        },
        {
            kind: "gitlab",
            expression: atStart(
                /glpat-[0-9a-zA-Z_-]{27,300}\.[0-9a-z]{2}[0-9a-z]{7}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "aws",
            expression: atStart(
                /(?:A3T[A-Z0-9]|AKIA|ASIA|ABIA|ACCA)[A-Z2-7]{16}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "stripe",
            expression: atStart(
                /(?:sk|rk)_(?:test|live|prod)_[a-zA-Z0-9]{10,99}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "openai",
            expression: atStart(
                /(?:sk-(?:proj|svcacct|admin)-(?:[A-Za-z0-9_-]{74}|[A-Za-z0-9_-]{58})T3BlbkFJ(?:[A-Za-z0-9_-]{74}|[A-Za-z0-9_-]{58})|sk-[a-zA-Z0-9]{20}T3BlbkFJ[a-zA-Z0-9]{20})(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "anthropic",
            expression: atStart(
                /sk-ant-(?:admin01|api03)-[a-zA-Z0-9_-]{93}AA(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "slack",
            expression: atStart(
                /xapp-\d-[A-Z0-9]+-\d+-[a-z0-9]+(?![A-Za-z0-9])/gi,
            ),
        },
        {
            kind: "slack",
            expression: atStart(
                /xoxb-[0-9]{10,13}-[0-9]{10,13}[a-zA-Z0-9-]*(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "slack",
            expression: atStart(
                /xoxe\.xox[bp]-\d-[A-Z0-9]{163,166}(?![A-Za-z0-9])/gi,
            ),
        },
        {
            kind: "slack",
            expression: atStart(/xoxe-\d-[A-Z0-9]{146}(?![A-Za-z0-9])/gi),
        },
        {
            kind: "slack",
            expression: atStart(
                /xoxb-[0-9]{8,14}-[a-zA-Z0-9]{18,26}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "slack",
            expression: atStart(
                /xox[os]-\d+-\d+-\d+-[a-fA-F\d]+(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "slack",
            expression: atStart(
                /xox[ar]-(?:\d-)?[0-9a-zA-Z]{8,48}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "slack",
            expression: atStart(
                /xox[pe](?:-[0-9]{10,13}){3}-[a-zA-Z0-9-]{28,34}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "slackWebhook",
            expression:
                /(?:https?:\/\/)?hooks\.slack\.com\/(?:services|workflows|triggers)\/[\w+/=-]{43,}/g,
        },
        {
            kind: "google",
            expression: atStart(/AIza[\w-]{35}(?![A-Za-z0-9])/g),
        },
        {
            kind: "google",
            expression: atStart(/AQ\.[\w-]{40,256}(?![A-Za-z0-9])/g),
            isSecret: hasDigit,
        },
        {
            kind: "aws",
            expression: atStart(
                /ABSK[A-Za-z0-9+/]{109,269}={0,2}(?![A-Za-z0-9+/=])/g,
            ),
        },
        {
            kind: "aws",
            expression: atStart(
                /bedrock-api-key-YmVkcm9jay5hbWF6b25hd3MuY29t[A-Za-z0-9+/]*={0,2}/g,
            ),
        },
        {
            kind: "cloudflare",
            expression: atStart(
                /cf(?:k|ut|at)_[A-Za-z0-9]{40,256}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "npm",
            expression: atStart(/npm_[a-z0-9]{36}(?![A-Za-z0-9])/gi),
        },
        {
            kind: "pypi",
            expression: atStart(
                /pypi-AgEIcHlwaS5vcmc[\w-]{50,1000}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "sendgrid",
            expression: atStart(/SG\.[\w-]{22}\.[\w-]{43}(?![A-Za-z0-9])/g),
        },
        {
            kind: "twilio",
            expression: atStart(/SK[0-9a-fA-F]{32}(?![A-Za-z0-9])/g),
        },
        {
            kind: "shopify",
            expression: atStart(
                /shp(?:at|ca|pa|ss)_[a-fA-F0-9]{32}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "discord",
            expression: atStart(
                /[MNO][DTjz][A-Za-z\d]{2}(?:[MNO][DTjz][A-Za-z\d]{2}){4,6}[A-Za-z\d]{0,3}\.[\w-]{6}\.[\w-]{27,}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "jwt",
            // The expression is slow on a long run of `ey-`.
            needs: ".ey",
            expression: atStart(
                /ey[AJ][\w-]{16,4096}={0,2}\.ey[\w-]{10,}={0,2}\.[\w-]*={0,2}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "anthropic",
            expression: atStart(/sk-ant-oat01-[\w-]{32,300}(?![A-Za-z0-9])/g),
        },
        {
            kind: "huggingface",
            expression: atStart(/(?:hf|api_org)_[a-zA-Z]{34}(?![A-Za-z0-9])/g),
        },
        {
            kind: "groq",
            expression: atStart(/gsk_[a-zA-Z0-9]{20,256}(?![A-Za-z0-9])/g),
        },
        {
            kind: "vercel",
            expression: atStart(
                /vc[aikpr]_[a-zA-Z0-9]{20,256}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "xai",
            expression: atStart(/xai-[a-zA-Z0-9]{32,256}(?![A-Za-z0-9])/g),
        },
        {
            kind: "openrouter",
            expression: atStart(/sk-or-v1-[0-9a-f]{64}(?![A-Za-z0-9])/g),
        },
        {
            kind: "google",
            expression: atStart(/GOCSPX-[\w-]{28}(?![A-Za-z0-9])/g),
        },
        {
            kind: "google",
            expression: atStart(/ya29\.[\w-]{20,2048}(?![A-Za-z0-9])/g),
            isSecret: hasDigit,
        },
        {
            kind: "stripe",
            expression: atStart(/whsec_[A-Za-z0-9]{32,256}(?![A-Za-z0-9])/g),
        },
        {
            kind: "digitalocean",
            expression: atStart(
                /(?:dop|doo|dor)_v1_[a-f0-9]{64}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "supabase",
            expression: atStart(
                /(?:sbp|sb_secret)_[\w-]{20,128}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "linear",
            expression: atStart(/lin_api_[a-zA-Z0-9]{40}(?![A-Za-z0-9])/g),
        },
        {
            kind: "notion",
            expression: atStart(
                /(?:ntn_[0-9]{11}[A-Za-z0-9]{35}|secret_[A-Za-z0-9]{40,128})(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "databricks",
            expression: atStart(/dapi[a-f0-9]{32}(?:-\d)?(?![A-Za-z0-9])/g),
        },
        {
            kind: "resend",
            expression: atStart(
                /re_[A-Za-z0-9]{8}_[A-Za-z0-9]{24}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "telegram",
            expression: atStart(
                /\d{8,10}:AA[\w-]{32,33}(?![A-Za-z0-9])/g,
                "\\d",
            ),
        },
        {
            kind: "discord",
            expression:
                /https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/(?:v\d{1,2}\/)?webhooks\/\d{1,20}\/[\w-]{20,256}/g,
        },
        {
            kind: "vault",
            expression: atStart(/hvs\.[\w-]{90,120}(?![A-Za-z0-9])/g),
        },
        {
            kind: "vault",
            expression: atStart(/hvb\.[\w-]{138,300}(?![A-Za-z0-9])/g),
        },
        {
            kind: "grafana",
            expression: atStart(
                /glsa_[A-Za-z0-9]{32}_[A-Fa-f0-9]{8}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "atlassian",
            expression: atStart(/ATATT3[\w=-]{186}(?![A-Za-z0-9])/g),
        },
        {
            kind: "docker",
            expression: atStart(/dckr_pat_[\w-]{27}(?![A-Za-z0-9])/g),
        },
        {
            kind: "postman",
            expression: atStart(
                /PMAK-[A-Fa-f0-9]{24}-[A-Fa-f0-9]{34}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "sentry",
            expression: atStart(/sntryu_[a-f0-9]{64}(?![A-Za-z0-9])/g),
        },
        {
            kind: "newRelic",
            expression: atStart(/NRAK-[A-Za-z0-9]{27}(?![A-Za-z0-9])/g),
        },
        {
            kind: "replicate",
            expression: atStart(/r8_[\w-]{37}(?![A-Za-z0-9])/g),
        },
        {
            kind: "figma",
            expression: atStart(/figd_[\w-]{40}(?![A-Za-z0-9])/g),
        },
        {
            kind: "perplexity",
            expression: atStart(/pplx-[A-Za-z0-9]{48}(?![A-Za-z0-9])/g),
        },
        {
            kind: "doppler",
            expression: atStart(/dp\.pt\.[A-Za-z0-9]{43}(?![A-Za-z0-9])/g),
        },
        {
            kind: "rubygems",
            expression: atStart(/rubygems_[a-f0-9]{48}(?![A-Za-z0-9])/g),
        },
        // It does not end at the dot of a sentence.
        {
            kind: "planetscale",
            expression: atStart(
                /pscale_tkn_[\w=.-]{31,63}[\w=-](?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "terraformCloud",
            // The marker stands after 14 characters.
            needs: ".atlasv1.",
            expression: atStart(
                /[A-Za-z0-9]{14}\.atlasv1\.[\w=-]{60,70}(?![A-Za-z0-9])/g,
            ),
        },
        {
            kind: "azure",
            needs: "Q~",
            expression: atStart(
                /[\w~.]{3}\dQ~[\w~.-]{30,33}[\w~-](?![\w~-]|\.[\w~])/g,
                "A-Za-z0-9_~.-",
            ),
        },
        ...listHeaderPatterns(),
        // `Bearer` without the header name, when the value looks like a token.
        {
            kind: "authorization",
            expression: atStart(
                /bearer(?:[ \t]+|\s{1,8})([\w.~+/=|:!%-]{8,})/dgi,
            ),
            // Words such as `authentication/authorization` are prose, and
            // `accessToken` and `token_type` are names in code.
            isSecret: (value) =>
                !/^[a-z]+(?:[/_][a-z]+|[A-Z][a-z]+)*$/.test(value) &&
                /\d|[a-z][A-Z]|[_+/=~]/.test(value),
        },
        // `Basic` without the header name, when the value is `name:password`.
        {
            kind: "authorization",
            expression: atStart(
                /basic(?:[ \t]+|\s{1,8})([A-Za-z0-9+/]{4,}={0,2})/dgi,
            ),
            isSecret: isBasicCredentials,
        },
        // The password of `scheme://user:password@host`. Digits before an
        // escaped line break, a CJK mark, or `,` or `|` and an email address
        // are a port.
        {
            kind: "urlPassword",
            expression: new RegExp(
                String.raw`:\/\/[^\s/?#"'<>:[]{0,256}:(?!PORT)([^\s/?#"'<>]+)(?=@)`.replace(
                    "PORT",
                    port,
                ),
                "dg",
            ),
            isSecret: isNotVariable,
        },
        // A password that holds `/`, `?` or `#` without percent-encoding.
        {
            kind: "urlPassword",
            expression: new RegExp(
                String.raw`:\/\/[^\s/?#"'<>:[]{0,256}:(?!\d{1,5}[/?#]|PORT)([^\s"'<>@/?#]{0,256}[/?#][^\s"'<>@]{0,256}(?:@[^\s"'<>@/?#]{0,256})?)(?=@)`.replace(
                    "PORT",
                    port,
                ),
                "dg",
            ),
            isSecret: isNotVariable,
        },
        // Such a password with `@` before the mark, as in `p@ss#1`. What
        // follows that `@` has no `.` or port, so it is not taken for the host.
        // A `=` or a path part that starts with `@` keeps the usual reading.
        {
            kind: "urlPassword",
            expression: new RegExp(
                String.raw`:\/\/[^\s/?#"'<>:[]{0,256}:(?!PORT)((?:[^\s"'<>@/?#]{0,256}@){1,4}(?!localhost[/?#])[^\s"'<>@/?#.:[]{0,256}[/?#][^\s"'<>@=]{0,256}(?<!\/))(?=@)`.replace(
                    "PORT",
                    port,
                ),
                "dg",
            ),
            isSecret: isNotVariable,
        },
    ];
}

/**
 * The credentials of an `Authorization` header: after a known scheme,
 * whatever their shape, after another word when they look like a key, and
 * without a scheme when they are one long key.
 */
function listHeaderPatterns(): SecretPatternType[] {
    // A quote, also escaped (`\"`) or doubled (`""`).
    const quote = "\\\\{0,7}[\"'`]{1,2}";
    // The name and what stands between it and its value: a header line, a
    // property, a call such as `set("Authorization", …)` or a pair of
    // `"name"` and `"value"`.
    const header =
        `authorization(?:(?:${quote}\\]?)?[ \\t]*(?:=>|:=|[:=])` +
        `|${quote}[ \\t]*,(?:(?:[ \\t]*|\\s{0,16})${quote}value${quote}[ \\t]*:)?)` +
        `[ \\t]*(?:\\[(?:[ \\t]*|\\s{0,8}))?(?:${quote})?`;
    const token = "[\\w.~+/=|:!%-]+";
    // A quoted value does not start with what follows a closing quote.
    const open = "(?![ \\t]*[,;)\\]}])";
    const quoted = ['"', "'"].flatMap((mark) => [
        `${mark}${mark}${open}[^${mark}\\\\\\r\\n]{0,4096}${mark}${mark}`,
        `${mark}${open}(?:[^${mark}\\\\\\r\\n]|\\\\.){0,4096}${mark}(?!\\w)`,
        `\\\\{1,7}${mark}[^${mark}\\\\\\r\\n]{0,4096}\\\\{1,7}${mark}`,
    ]);
    // The last two are a value whose closing quote is missing, and a bare one.
    const value = [
        ...quoted,
        "\\\\{0,7}[\"'][^\\s,\"'`\\\\]+",
        "[^\\s,\"'`\\\\<>{}[\\]]+",
    ].join("|");
    // `name=value`, as Digest, OAuth 1 and AWS signatures write credentials.
    // The `=` that pads Base64 is not one.
    const parameter = `[A-Za-z_][\\w.*-]{0,64}[ \\t]*=(?!=)[ \\t]*(?:${value})`;
    // One `=` before a space, `;` or `)` pads when it makes the length a multiple
    // of four.
    const padded = "(?:[\\w-]{4})*[\\w-]{3}=[ \\t;)]";
    const credentials = `(?:(?!${padded})${parameter}(?:[ \\t]*,[ \\t]*${parameter}){0,31}|${token})`;
    const schemes =
        "bearer|basic|digest|token|apikey|api-key|apitoken|oauth|jwt|key|aws4-hmac-sha256|aws|hmac|sharedkeylite|sharedkey|negotiate|ntlm|hoba|mutual|vapid|scram-sha-1|scram-sha-256|dpop|splunk|sso-key|klaviyo-api-key|bot";

    return [
        {
            kind: "authorization",
            expression: new RegExp(
                `${header}(?:${schemes})(?![\\w-])(?:[ \\t]+|\\s{1,8})(${credentials})`,
                "dgi",
            ),
        },
        {
            kind: "authorization",
            expression: new RegExp(
                `${header}[A-Za-z][\\w-]{0,40}[ \\t]+(${credentials})`,
                "dgi",
            ),
            isSecret: (secret) => secret.length >= 8 && /\d/.test(secret),
        },
        {
            kind: "authorization",
            expression: new RegExp(
                `${header}(?!(?:${schemes})(?![\\w-]))([\\w~+/=-]{16,})` +
                    "(?![\\w.~+/=|:!%([{<-]|[ \\t]+(?![A-Za-z_][\\w.-]{0,64}=)[A-Za-z0-9])",
                "dgi",
            ),
            isSecret: (secret) => /\d/.test(secret) && /[a-z]/i.test(secret),
        },
    ];
}

/** Whether what follows the prefix holds a digit, as a random key does. */
function hasDigit(match: string): boolean {
    return /\.[\w-]*\d/.test(match);
}

/** Whether a password is more than the name of a variable. */
function isNotVariable(password: string): boolean {
    return !/^\$(?:\{[\w.]{1,100}\}|[A-Z_][A-Z\d_]{0,100})$/.test(password);
}

/**
 * Whether `value` is Base64 of UTF-8 text `name:password`. Both parts must be
 * filled: words such as `Only` and `Once` decode to text that starts with `:`.
 */
function isBasicCredentials(value: string): boolean {
    const digits = value.replace(/=+$/, "");
    if (digits.length % 4 === 1) return false;

    const bytes = Uint8Array.from(atob(digits), (byte) => byte.charCodeAt(0));
    try {
        const pair = new TextDecoder("utf-8", { fatal: true }).decode(bytes);

        return /^[^\p{Cc}:]+:\P{Cc}+$/u.test(pair);
    } catch {
        return false;
    }
}
