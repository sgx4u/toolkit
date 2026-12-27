import { describe, expect, it } from "vitest";
import { redactObject } from "../redact-object/redact-object.js";
import { redactSecrets } from "./redact-secrets.js";
import { redactText } from "../redact-text/redact-text.js";
import { redactUrl } from "../redact-url/redact-url.js";
import { restoreText } from "../restore-text/restore-text.js";

// An empty piece inside each fake token, so that secret scanners do not read
// a test value in this file as a real key.
const cut = "";
const privateKeyHeader = `-----BEGIN PRIVATE${cut} KEY-----`;
const privateKeyFooter = `-----END PRIVATE${cut} KEY-----`;

const github = `gh${cut}p_abcdefghijklmnopqrstuvwxyz1234567890`;
const gitlab = `gl${cut}pat-abcdefghij1234567890`;
const aws = `AK${cut}IAIOSFODNN7EXAMPLE`;
const stripe = `sk${cut}_test_51FakeStripeKeyValue12`;
const openai = `sk-abcdefghijklmnopqrstT3Blb${cut}kFJabcdefghij1234567890`;
const anthropic = `sk-ant-api03-${"a".repeat(93)}AA`;
const slack = `xo${cut}xb-1234567890-1234567890123-abcDEF`;
const slackWebhook = `https://hoo${cut}ks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX`;
const google = `AIza${"A".repeat(35)}`;
const npm = `np${cut}m_abcdefghijklmnopqrstuvwxyz1234567890`;
const pypi = `pypi-AgEIcHlwaS5vcmc${"a".repeat(50)}`;
const sendgrid = `SG.${"a".repeat(22)}.${"a".repeat(43)}`;
const twilio = `SK${"a".repeat(32)}`;
const shopify = `shpat_${"a".repeat(32)}`;
// The first part is Base64 of "123456789012345678".
const discord = `MTIzNDU2Nzg5MDEyMzQ1Njc4.${"b".repeat(6)}.${"c".repeat(27)}`;
const jwt = `ey${cut}JhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturex`;
const privateKey = [privateKeyHeader, "A".repeat(64), privateKeyFooter].join(
    "\n",
);

describe("redactSecrets", () => {
    it("redacts a real-shaped fake value of every kind", () => {
        const samples: [string, string][] = [
            [github, "github"],
            [`gh${cut}o_abcdefghijklmnopqrstuvwxyz1234567890`, "github"],
            [`gh${cut}u_abcdefghijklmnopqrstuvwxyz1234567890`, "github"],
            [`gh${cut}s_abcdefghijklmnopqrstuvwxyz1234567890`, "github"],
            [`gh${cut}r_abcdefghijklmnopqrstuvwxyz1234567890`, "github"],
            [`github_pat_${"a".repeat(82)}`, "github"],
            [gitlab, "gitlab"],
            [aws, "aws"],
            [stripe, "stripe"],
            [`rk${cut}_live_51FakeStripeKeyValue12`, "stripe"],
            [openai, "openai"],
            [anthropic, "anthropic"],
            [slack, "slack"],
            [slackWebhook, "slackWebhook"],
            [google, "google"],
            [npm, "npm"],
            [pypi, "pypi"],
            [sendgrid, "sendgrid"],
            [twilio, "twilio"],
            [shopify, "shopify"],
            [discord, "discord"],
            [jwt, "jwt"],
            [privateKey, "privateKey"],
        ];
        for (const [secret] of samples) {
            expect(redactSecrets(`before ${secret} after`)).toBe(
                "before [REDACTED] after",
            );
        }
    });

    it("leaves ordinary text unchanged", () => {
        const ordinary = [
            "hello world",
            "ghp_short",
            "AKIA123",
            "sk_test_short",
            "the word discord appears with deadbeef",
            "https://example.com/hooks",
            "BEGIN PRIVATE KEY without markers",
            "-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----",
            `${privateKeyHeader}\nshort\n${privateKeyFooter}`,
        ];
        for (const text of ordinary) {
            expect(redactSecrets(text)).toBe(text);
        }
    });

    it("uses a custom replacement and a replacement function", () => {
        expect(redactSecrets({ text: github, replacement: "***" })).toBe("***");
        expect(
            redactSecrets({
                text: `key ${github}`,
                replacement: (kind, matched) => `${kind}:${matched.length}`,
            }),
        ).toBe("key github:40");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "plain" });
        expect(redactSecrets(input)).toBe("plain");
        expect(input).toEqual({ text: "plain" });
    });
    it("scans many headers before a bad footer in linear time", () => {
        const text = privateKeyHeader.repeat(20_000) + "-----END x-----";
        const started = performance.now();
        expect(redactSecrets(text)).toBe(text);
        expect(performance.now() - started).toBeLessThan(500);
    });
    it("replaces a whole JWT with Base64 padding in any part", () => {
        const signature = "SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
        const samples = [
            `ey${cut}JhbGciOiJub25lIn0=.eyJzdWIiOiIxMjM0NSJ9.${signature}`,
            `ey${cut}JhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0=.${signature}`,
            `ey${cut}JhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NSJ9.${signature}=`,
        ];
        for (const token of samples) {
            expect(redactSecrets(`Bearer ${token}`)).toBe("Bearer [REDACTED]");
            expect(redactSecrets(`"${token}"`)).toBe('"[REDACTED]"');
        }
    });

    it("finishes a long run of JWT-like parts in linear time", () => {
        const text =
            "ey".repeat(50_000) +
            ".eyAAAAAAAAAAAAAAAAAAA." +
            "A".repeat(100_000) +
            "=B";
        const started = performance.now();
        redactSecrets(text);
        expect(performance.now() - started).toBeLessThan(500);
    });
    it("replaces a JWT with a short payload", () => {
        const token = `ey${cut}JhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMifQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk`;
        expect(redactSecrets(`auth ${token}`)).toBe("auth [REDACTED]");
    });
    it("replaces a whole token that ends in - or =", () => {
        const google = `AIza${"A".repeat(34)}-`;
        expect(redactSecrets(google)).toBe("[REDACTED]");
        expect(redactSecrets(`key=${google}`)).toBe("key=[REDACTED]");
        expect(redactSecrets(`glpat-${"a".repeat(19)}-`)).toBe("[REDACTED]");
        expect(
            redactSecrets(`xo${cut}xb-1234567890-1234567890123-abcDEF-`),
        ).toBe("[REDACTED]");
        expect(redactSecrets(`SG.${"a".repeat(22)}.${"a".repeat(42)}-`)).toBe(
            "[REDACTED]",
        );
    });

    it("replaces a JWT whose header holds - or _", () => {
        expect(
            redactSecrets(
                `ey${cut}JhbGciOiJIUzI1NiIsImtpZCI6Ij4-PiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturexx`,
            ),
        ).toBe("[REDACTED]");
        expect(
            redactSecrets(
                `ey${cut}JhbGciOiJIUzI1NiIsImtpZCI6Ij8_PyJ9.eyJzdWIiOiIxIn0.signaturexx`,
            ),
        ).toBe("[REDACTED]");
    });
    it("keeps the text around a key block after a wide lower case", () => {
        const block = `${privateKeyHeader}\n${"A".repeat(64)}\n${privateKeyFooter}`;
        expect(redactSecrets(`\u0130${block}`)).toBe("\u0130[REDACTED]");
        const inner = `${privateKeyHeader}\n\u0130${"A".repeat(64)}\n${privateKeyFooter}`;
        expect(redactSecrets(`before\n${inner}\nafter`)).toBe(
            "before\n[REDACTED]\nafter",
        );
    });

    it("replaces a SendGrid key, a Discord token and a Slack workflow URL whole", () => {
        expect(
            redactSecrets(
                `Use SG${cut}.Ab3_-dEfGhIjKlMnOpQrSt.UvWxYz0123456789AbCdEfGhIjKlMnOpQrStUvWxYz0.`,
            ),
        ).toBe("Use [REDACTED].");
        expect(
            redactSecrets(
                `DISCORD_TOKEN=OT${cut}gxMzQ2MzQwMDQ0ODAwMDAw.G8f3kQ.nnnnnnnnnnnnnnnnnnnnnnnnnnn`,
            ),
        ).toBe("DISCORD_TOKEN=[REDACTED]");
        expect(
            redactSecrets(
                `see https://hoo${cut}ks.slack.com/workflows/T024BE7LD/A024BE7JD/399837339837/XXXXXXXXXXXXXXXXXXXXXXXX please`,
            ),
        ).toBe("see [REDACTED] please");
    });
    it("replaces an unsecured JWT with an empty signature", () => {
        const token = `ey${cut}JhbGciOiJub25lIn0.eyJzdWIiOiIxMjM0NTY3ODkwIn0.`;
        expect(redactSecrets(`Bearer ${token}`)).toBe("Bearer [REDACTED]");
        expect(redactSecrets(`{"access_token":"${token}"}`)).toBe(
            '{"access_token":"[REDACTED]"}',
        );
    });
    it("replaces a token joined to text by an underscore", () => {
        const github = `gh${cut}p_abcdefghijklmnopqrstuvwxyz1234567890`;
        expect(redactSecrets(`token_${github}`)).toBe("token_[REDACTED]");
        expect(redactSecrets(`_${github}`)).toBe("_[REDACTED]");
        expect(redactSecrets(`${github}_`)).toBe("[REDACTED]_");
        expect(redactSecrets(`x_shpat_${"a".repeat(32)}`)).toBe("x_[REDACTED]");
        expect(redactSecrets(`ghp_${"a".repeat(37)}`)).toBe(
            `ghp_${"a".repeat(37)}`,
        );
    });
    it.each([36, 76, 255])(
        "replaces a GitHub refresh token of %i characters",
        (length) => {
            const token = `gh${cut}r_${"a1B2".repeat(64).slice(0, length)}`;
            expect(redactSecrets(`refresh ${token}, then`)).toBe(
                "refresh [REDACTED], then",
            );
        },
    );
    it.each([35, 256])(
        "leaves ghr_ with %i characters after it as it is",
        (length) => {
            const text = `refresh ghr_${"a1B2".repeat(64).slice(0, length)}`;
            expect(redactSecrets(text)).toBe(text);
        },
    );
    it("replaces a full-length key followed by _, - or =", () => {
        const google = `AIza${"A".repeat(35)}`;
        expect(redactSecrets(`${google}_`)).toBe("[REDACTED]_");
        expect(redactSecrets(`${google}-x`)).toBe("[REDACTED]-x");
        expect(redactSecrets(`gl${cut}pat-abcdefghij1234567890_`)).toBe(
            "[REDACTED]_",
        );
        expect(redactSecrets(`${openai}_`)).toBe("[REDACTED]_");
        expect(redactSecrets(`SG.${"a".repeat(22)}.${"a".repeat(43)}=`)).toBe(
            "[REDACTED]=",
        );
        expect(redactSecrets(`SG.${"a".repeat(22)}.${"a".repeat(43)}_`)).toBe(
            "[REDACTED]_",
        );
    });
    it("ends a JWT at a slash, which base64url does not use", () => {
        expect(
            redactSecrets(
                `https://example.com/ey${cut}JhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.c2lnbmF0dXJl/file`,
            ),
        ).toBe("https://example.com/[REDACTED]/file");
    });
});

describe("redactSecrets, more shapes", () => {
    const hex = "a1".repeat(32);

    it.each([
        ["huggingface", `h${cut}f_${"a".repeat(34)}`],
        ["huggingface", `api_${cut}org_${"a".repeat(34)}`],
        ["groq", `gs${cut}k_${"a".repeat(52)}`],
        ["vercel", `vc${cut}p_${"aB1".repeat(18)}aB`],
        ["vercel", `vc${cut}i_${"aB1".repeat(18)}aB`],
        ["vercel", `vc${cut}a_${"aB1".repeat(18)}aB`],
        ["vercel", `vc${cut}r_${"aB1".repeat(18)}aB`],
        ["vercel", `vc${cut}k_${"a".repeat(20)}`],
        ["xai", `xa${cut}i-${"a".repeat(80)}`],
        ["supabase", `sb${cut}p_fc_${"a".repeat(40)}`],
        ["groq", `gs${cut}k_${"a".repeat(40)}`],
        ["openrouter", `sk-or${cut}-v1-${hex}`],
        ["anthropic", `sk-ant${cut}-oat01-${"a".repeat(90)}`],
        ["google", `GOC${cut}SPX-${"a".repeat(28)}`],
        ["google", `ya${cut}29.a0${"a".repeat(60)}`],
        ["stripe", `wh${cut}sec_${"a".repeat(32)}`],
        ["digitalocean", `dop${cut}_v1_${hex}`],
        ["supabase", `sb_${cut}secret_${"a".repeat(31)}`],
        ["supabase", `sb${cut}p_${"a".repeat(40)}`],
        ["linear", `lin_${cut}api_${"a".repeat(40)}`],
        ["notion", `nt${cut}n_${"1".repeat(11)}${"a".repeat(35)}`],
        ["notion", `sec${cut}ret_${"a".repeat(43)}`],
        ["databricks", `da${cut}pi${"a1".repeat(16)}-2`],
        ["resend", `r${cut}e_${"a".repeat(8)}_${"b".repeat(24)}`],
        ["telegram", `123456789:A${cut}A${"b".repeat(33)}`],
        [
            "discord",
            `https://discord${cut}.com/api/webhooks/${"1".repeat(18)}/${"a".repeat(68)}`,
        ],
    ])("replaces a %s secret", (kind, secret) => {
        expect(
            redactSecrets({
                text: `before ${secret} after`,
                replacement: (found) => found,
            }),
        ).toBe(`before ${kind} after`);
    });

    it.each([
        ["Authorization: Bearer abc", "Authorization: Bearer [REDACTED]"],
        ['"authorization":"Token abc"', '"authorization":"Token [REDACTED]"'],
        [
            "Authorization: `Bearer abc123`",
            "Authorization: `Bearer [REDACTED]`",
        ],
        [
            "Proxy-Authorization: Basic zz",
            "Proxy-Authorization: Basic [REDACTED]",
        ],
        ["sent bearer abc123def456.", "sent bearer [REDACTED]."],
        ["Bearer\u00a0AbCdEfGhIj", "Bearer\u00a0[REDACTED]"],
        ["Basic dTpw", "Basic [REDACTED]"],
        // `u:pässword` as UTF-8.
        ["Basic dTpww6Rzc3dvcmQ=", "Basic [REDACTED]"],
        [
            `Authorization: Basic ${btoa("key:")}`,
            "Authorization: Basic [REDACTED]",
        ],
        ["https://u:hunter2@h/x", "https://u:[REDACTED]@h/x"],
        ["db redis://:pw@cache:6379", "db redis://:[REDACTED]@cache:6379"],
        ["postgres://u:pa/ss@h/db", "postgres://u:[REDACTED]@h/db"],
    ])("replaces only the value in %s", (text, expected) => {
        expect(redactSecrets(text)).toBe(expected);
    });

    it.each([
        "the bearer of responsibility",
        "Bearer authentication-based access",
        "Basic understanding of it",
        "Basic aGVsbG8=",
        "Basic abcde",
        "Basic Options",
        "Visual Basic Outlook macros",
        "Basic Only",
        "Basic Once",
        "Basic Open",
        "Basic OpenAI",
        `Basic ${btoa(":password")}`,
        `Basic ${btoa("name:")}`,
        `Basic ${btoa("name:pass\n")}`,
        "http://localhost:3000/@user",
        "http://[::1]:80/a@b",
        "ssh://git@github.com:22/a",
        "see http://a.example: ask jane@example.com",
        "re_export_of_the_module and secret_santa_list",
        "hf_model, gsk_key, xai-client, dapi_client, whsec_test",
        "sb_secret_key, lin_api_url, ntn_1 and ya29.x",
        `vcp_key, vca_token_of_the_application and vck_${"a".repeat(19)}`,
        `svcp_${"a".repeat(56)} and vcs_${"a".repeat(56)}`,
        "at 12345678:AAbb",
    ])("leaves %s as it is", (text) => {
        expect(redactSecrets(text)).toBe(text);
    });

    it.each([
        "1|AbCdEf0123456789ZyXw",
        "abc123:s3cretvalue99",
        "00Dxx0000001gPL!AQ4AQFh0",
        "abc123%3Ds3cretvalue99",
    ])("hides the whole Authorization value %s", (token) => {
        for (const scheme of ["Bearer", "ApiKey"]) {
            expect(redactSecrets(`Authorization: ${scheme} ${token}`)).toBe(
                `Authorization: ${scheme} [REDACTED]`,
            );
        }
        expect(redactSecrets(`Bearer ${token}`)).toBe("Bearer [REDACTED]");
    });

    it("leaves the mark that ends a clause", () => {
        expect(redactSecrets("Authorization: Bearer abc123: expired")).toBe(
            "Authorization: Bearer [REDACTED]: expired",
        );
        expect(redactSecrets("postgres://u:hunter2!@db/app")).toBe(
            "postgres://u:[REDACTED]@db/app",
        );
    });

    it("reads words joined by a slash as prose without the header name", () => {
        const text = "Use Bearer authentication/authorization headers.";
        expect(redactSecrets(text)).toBe(text);
        expect(
            redactSecrets("Authorization: Bearer authentication/authorization"),
        ).toBe("Authorization: Bearer [REDACTED]");
    });

    it("finds a secret right after an escape of escaped or encoded text", () => {
        expect(
            redactSecrets(JSON.stringify({ log: `key:\n${github}\t${aws}` })),
        ).toBe('{"log":"key:\\n[REDACTED]\\t[REDACTED]"}');
        for (const escape of ["%3D", "%20", "\\u003d", "\\x3d", "\\r"]) {
            expect(redactSecrets(`token${escape}${github}`)).toBe(
                `token${escape}[REDACTED]`,
            );
        }
        expect(redactSecrets(`word${github}`)).toBe(`word${github}`);
    });

    it("finds a JSON Web Token with a large header", () => {
        const token = `ey${"J".repeat(4000)}.eyJzdWIiOiIxIn0.abc`;
        expect(redactSecrets(token)).toBe("[REDACTED]");
    });
});

describe("redactSecrets, a port followed by an address", () => {
    it.each([
        "GET http://localhost:3000,user=jane@example.com",
        "jdbc:postgresql://db:5432;user=jane@example.com",
    ])("leaves %s", (text) => {
        expect(redactSecrets(text)).toBe(text);
    });

    it("still hides a password that starts with digits and a comma", () => {
        expect(redactSecrets("redis://app:2024,Secret@host")).toBe(
            "redis://app:[REDACTED]@host",
        );
    });
});

describe("redactSecrets, long values", () => {
    it("replaces a long URL password and a long Bearer value whole", () => {
        const long = "a1".repeat(6000);
        expect(redactSecrets(`db://admin:${long}@host`)).toBe(
            "db://admin:[REDACTED]@host",
        );
        expect(redactSecrets(`Bearer ${long}`)).toBe("Bearer [REDACTED]");
        expect(redactSecrets(`Authorization: Token ${long}`)).toBe(
            "Authorization: Token [REDACTED]",
        );
    });
});

describe("redactSecrets, a URL password with @ and then /, ? or #", () => {
    it.each([
        [
            "postgres://admin:P@ssw0rd#1@db.example.com/app",
            "db.example.com/app",
        ],
        ["redis://:p@ss?x@host:6379", "host:6379"],
        ["postgres://admin:pa@ss/word@db/app", "db/app"],
        ["postgres://admin:pa/ss@word@db/app", "db/app"],
        ["amqp://admin:p@ss@w#rd@rabbitmq", "rabbitmq"],
        ["postgres://admin:pa#ss@db.example.com", "db.example.com"],
    ])("hides the whole password of %s", (url, host) => {
        const start = url.slice(0, url.indexOf(":", url.indexOf("//")) + 1);
        expect(redactSecrets(url)).toBe(`${start}[REDACTED]@${host}`);
        expect(redactUrl(url)).toBe(`${start}[REDACTED]@${host}`);
        const { text, vault } = redactText({ text: url });
        expect(text).toBe(`${start}[SECRET_1]@${host}`);
        expect(restoreText({ text, vault })).toBe(url);
        expect(redactObject({ value: [url] }).value).toEqual([
            `${start}[SECRET_1]@${host}`,
        ]);
    });

    it("hides it after a bare //", () => {
        expect(redactUrl("//admin:P@ssw0rd#1@db.example.com")).toBe(
            "//admin:[REDACTED]@db.example.com",
        );
    });

    it.each([
        [
            "https://u:pw@registry.npmjs.org/@scope/x",
            "registry.npmjs.org/@scope/x",
        ],
        ["http://u:pw@verdaccio/@scope/x", "verdaccio/@scope/x"],
        ["http://u:pw@api:3000/users?to=a@b.com", "api:3000/users?to=a@b.com"],
        ["http://u:pw@api/users?to=a@b.com", "api/users?to=a@b.com"],
        ["http://u:pw@localhost/a/b@c", "localhost/a/b@c"],
    ])("keeps the host and what follows of %s", (url, rest) => {
        const start = url.slice(0, url.indexOf(":", url.indexOf("//")) + 1);
        expect(redactUrl(url)).toBe(`${start}[REDACTED]@${rest}`);
    });
});

describe("redactSecrets with the tokens of more services", () => {
    const fill = (length: number) => "a1".repeat(length).slice(0, length);
    const samples: [string, string][] = [
        [`hv${cut}s.${fill(95)}`, "vault"],
        [`hv${cut}b.${fill(140)}`, "vault"],
        [`gl${cut}sa_${fill(32)}_${fill(8)}`, "grafana"],
        [`ATA${cut}TT3${fill(178)}=${fill(7)}`, "atlassian"],
        [`dck${cut}r_pat_${fill(27)}`, "docker"],
        [`PM${cut}AK-${fill(24)}-${fill(34)}`, "postman"],
        [`snt${cut}ryu_${fill(64)}`, "sentry"],
        [`NR${cut}AK-${"AB1".repeat(9)}`, "newRelic"],
        [`r${cut}8_${fill(37)}`, "replicate"],
        [`fi${cut}gd_${fill(40)}`, "figma"],
        [`pp${cut}lx-${fill(48)}`, "perplexity"],
        [`dp${cut}.pt.${fill(43)}`, "doppler"],
        [`ruby${cut}gems_${fill(48)}`, "rubygems"],
        [`psc${cut}ale_tkn_${fill(43)}`, "planetscale"],
        [`${fill(14)}.atl${cut}asv1.${fill(67)}`, "terraformCloud"],
        [`abc8${cut}Q~${fill(34)}`, "azure"],
        [`Ab_8${cut}Q~${fill(12)}.${fill(18)}`, "azure"],
    ];

    it.each(samples)("replaces %s", (secret, expected) => {
        const kinds: string[] = [];
        const replacement = (kind: string) => {
            kinds.push(kind);

            return "[X]";
        };

        expect(redactSecrets({ text: `use "${secret}".`, replacement })).toBe(
            'use "[X]".',
        );
        expect(redactSecrets(`It is ${secret}. Next`)).toBe(
            "It is [REDACTED]. Next",
        );
        expect(kinds).toEqual([expected]);
    });

    it("leaves ordinary text and short or joined shapes", () => {
        const texts = [
            "see hvs.example and glsa_token in the docs",
            `r${cut}8_${fill(36)}`,
            `r${cut}8_${fill(38)}`,
            `dp${cut}.pt.${fill(42)}`,
            `bar${cut}8_${fill(37)}`,
            "the FAQ~s page and Q~1",
            `https://example.com/a/abc8${cut}Q~${fill(20)}`,
            `abc8${cut}Q~${fill(60)}`,
            "module.atlasv1.html",
        ];
        for (const text of texts) expect(redactSecrets(text)).toBe(text);
    });
});

describe("redactSecrets on Gemini, Bedrock and Cloudflare keys", () => {
    const gemini = `AQ${cut}.Ab8RN6${"a1_-".repeat(11)}`;
    const bedrock = `AB${cut}SK${"Qm9+/".repeat(26)}=`;
    const bedrockShort = `bedrock-api${cut}-key-YmVkcm9jay5hbWF6b25hd3MuY29t${"Lz9+/a".repeat(200)}==`;
    const cloudflare = ["cfk", "cfut", "cfat"].map(
        (prefix) => `${prefix}${cut}_${"Ab1d".repeat(12)}`,
    );

    it.each([
        ["google", gemini],
        ["aws", bedrock],
        ["aws", bedrockShort],
        ...cloudflare.map((key) => ["cloudflare", key]),
    ])("replaces a %s key whole", (kind, key) => {
        const replacement = (found: string): string => found;
        expect(redactSecrets({ text: `key "${key}".`, replacement })).toBe(
            `key "${kind}".`,
        );
        expect(redactSecrets(`KEY=${key}\nnext`)).toBe("KEY=[REDACTED]\nnext");
    });

    it("finds a long-term Bedrock key at both published lengths", () => {
        for (const length of [109, 269]) {
            const key = `AB${cut}SK${"a".repeat(length)}`;
            expect(redactSecrets(`${key}==`)).toBe("[REDACTED]");
        }
    });

    it("leaves ordinary text that looks a little like a key", () => {
        const ordinary = [
            "FAQ.html and the AQ.index of the report",
            `AQ.${"a".repeat(39)}`,
            `FAQ.${"a".repeat(50)}`,
            "ABSK is a ticker",
            `ABSK${"a".repeat(108)}`,
            `ABSK${"a".repeat(270)}`,
            "set bedrock-api-key-id in the config",
            "call cfk_init() before cfat_close()",
            "cfut_update_the_cache_of_every_zone_before_the_deploy",
            `cfat_${"a".repeat(39)}`,
        ];
        for (const text of ordinary) {
            expect(redactSecrets(text)).toBe(text);
        }
    });
});

// Ordinary code and log text that each shape without a fixed word could take.
describe("redactSecrets, ordinary long text", () => {
    it.each([
        [
            "discord",
            "OrganizationMembershipService.invite.sendInvitationEmailToRecipient",
        ],
        [
            "discord",
            "org.acme.OrderFulfilmentOrchestrationService.create.validateInventoryReservations",
        ],
        [
            "discord",
            "    at NotificationDeliveryCoordinator.create.dispatchPendingNotificationsInBatches (worker.js:1:52013)",
        ],
        [
            "jwt",
            "eyeDropperToolConfiguration.eyeDropperButtonElement.addEventListener",
        ],
        [
            "sendgrid",
            "SG.utils.formatting.numbers.currency.withThousandsSeparatorsAndSign(value)",
        ],
        ["sendgrid", `SG.${"prototype.".repeat(6)}render()`],
        [
            "google",
            "AQ.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner",
        ],
        ["google", "ya29.componentWillReceiveUpdatedProperties(nextProps)"],
        ["telegram", "bundle.js:1734900015:Aborted the request"],
        ["terraformCloud", "node_modules/@hashicorp/atlas.atlasv1.client.js"],
        ["azure", "SELECT 'abc1Q~' FROM t WHERE q = 'FAQ~draft'"],
        ["vault", "const n = hvs.heightOfTheVisibleScrollableRegion;"],
        ["bearer", "the bearer accessToken and the bearer token_type field"],
        ["bearer", "Bearer authentication/authorization is described below"],
        [
            "basic",
            "Basic TypeScriptConfiguration and basic internationalization",
        ],
        [
            "urlPassword",
            "git clone https://x-access-token:${GH_TOKEN}@github.com/o/r.git",
        ],
        ["urlPassword", "redis://default:$REDIS_PASSWORD@cache:6379/0"],
        [
            "urlPassword",
            "2024,GET,http://localhost:3000,jane@example.com,200,OK",
        ],
        [
            "urlPassword",
            "2024|http://localhost:3000|jane@example.com|/a/b?c=1#d",
        ],
        [
            "urlPassword",
            'import map: {"react": "https://esm.sh:443/react@19.2.0"}',
        ],
    ])("leaves what the %s shape could take: %s", (_shape, text) => {
        expect(redactSecrets(text)).toBe(text);
    });

    it.each([
        ["a token after a dotted name", `guild.bot.${discord}`],
        [
            "a header with a space",
            "eyAiYWxnIjoiSFMyNTYifQ.eyJzdWIiOiIxIn0.c2ln",
        ],
        ["a password before a comma", "ftp://u:3000,abc@db"],
    ])("still hides %s", (_case, text) => {
        expect(redactSecrets(text)).toContain("[REDACTED]");
    });
});

describe("redactSecrets, every form of an Authorization header", () => {
    const key = "SEKRET1234abcd9876";
    const credentials = [
        `Bearer ${key}`,
        `Basic ${key}==`,
        `Digest username="bob", response="${key}"`,
        `Token token="${key}", nonce="abc"`,
        `ApiKey key="${key}"`,
        `AWS4-HMAC-SHA256 Credential=AKID/20130524/s3/aws4_request, SignedHeaders=host;x-amz-date, Signature=${key}`,
        `OAuth oauth_consumer_key="0685bd", oauth_signature="${key}%3D"`,
        `Frob ${key}`,
        key,
    ];
    const places: ((value: string) => string)[] = [
        (value) => `Authorization: ${value}\r\nHost: h`,
        (value) => `curl -H 'Authorization: ${value}' https://h`,
        (value) =>
            `curl -H "Authorization: ${value.replaceAll('"', '\\"')}" https://h`,
        (value) => JSON.stringify({ Authorization: value, x: 1 }),
        (value) =>
            JSON.stringify({ log: JSON.stringify({ authorization: value }) }),
        (value) => `authorization: '${value.replaceAll("'", "''")}'\nnext: 1`,
        (value) => `"Authorization: ${value.replaceAll('"', '""')}",x`,
        (value) => `headers["Authorization"] = '${value}';`,
        (value) =>
            `headers.set("Authorization", "${value.replaceAll('"', '\\"')}");`,
        (value) => JSON.stringify({ name: "Authorization", value }),
        (value) => `INFO authorization=${value} status=200`,
        (value) => `{ authorization: [ '${value}' ] }`,
    ];

    it.each(credentials)("hides %s wherever it stands", (value) => {
        for (const place of places) {
            expect(redactSecrets(place(value))).not.toContain("SEKRET");
        }
    });

    it.each(["Basic", "Bearer", "ApiKey2"])(
        "keeps what follows a padded %s value",
        (scheme) => {
            for (const rest of [" 401", " a=b", ' "GET /" 200', "; x", ") x"]) {
                expect(
                    redactSecrets(
                        `Authorization: ${scheme} dXNlcjpwYXNzd29yZDE=${rest}`,
                    ),
                ).toBe(`Authorization: ${scheme} [REDACTED]${rest}`);
            }
        },
    );

    it("hides a parameter with a space after its mark", () => {
        expect(redactSecrets("Authorization: Token token= abc123")).toBe(
            "Authorization: Token [REDACTED]",
        );
    });

    it.each([
        "authorization: string;",
        "const authorization = await getToken(user)",
        "authorization: req.headers.authorization",
        "isAuthorization = true",
    ])("keeps %s", (text) => {
        expect(redactSecrets(text)).toBe(text);
    });
});

describe("redactSecrets, a private key without its END line", () => {
    it.each([
        "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQ\nmore log",
        "-----BEGIN PRIVATE KEY-----\\nMIIEvQIBADANBgkqhkiG9w0BAQ",
        "-----BEGIN RSA PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQ\n-----END RSA PRIV",
    ])("hides the rest of %j", (key) => {
        expect(redactSecrets(`log ${key}`)).toBe("log [REDACTED]");
    });

    it("keeps a header that no key follows", () => {
        const text = "const header = '-----BEGIN PRIVATE KEY-----';\nrun()";
        expect(redactSecrets(text)).toBe(text);
    });
});

describe("redactSecrets, named secrets in quotes and on the next line", () => {
    const hide = (text: string): string =>
        redactSecrets({ text, isFindingNamedSecrets: true });

    it.each([
        'curl -H "Cookie: sid=\\"abc123\\"; a=1" https://h',
        '{"log":"Cookie: sid=\\"abc123\\"; theme=x"}',
        '"Authorization: Digest username=\\"bob\\", response=\\"abc123\\""',
        "'Cookie: n=O\\'Brien; sid=abc123'",
        "- 'Cookie: n=it''s; sid=abc123'",
        '"Cookie: a=""x""; sid=abc123"',
        "password:\n  abc123",
        "db:\n  password:\n    'abc123'\n  port: 1",
    ])("hides all of %j", (text) => {
        expect(hide(text)).not.toContain("abc123");
    });

    it("hides parameters when named secrets are the only kind", () => {
        const text = 'Authorization: Token token="a1", nonce="abc123"';
        expect(redactText({ text, kinds: ["namedSecret"] }).text).toBe(
            "Authorization: Token [NAMED_SECRET_1]",
        );
    });

    it.each([
        "password:\n  type: string",
        "class Password:\n    pass",
        "password:\nhunter2",
    ])("keeps %j", (text) => {
        expect(hide(text)).toBe(text);
    });
});
