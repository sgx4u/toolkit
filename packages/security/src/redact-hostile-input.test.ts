import { describe, expect, it } from "vitest";
import type { NationalIdCountryType } from "./index.js";
import * as redactPackage from "./topics/redact.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 5000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    "1".repeat(hostileLength),
    "1 ".repeat(hostileLength / 2),
    "+1 (".repeat(hostileLength / 4),
    "a@".repeat(hostileLength / 2),
    ":1.".repeat(Math.floor(hostileLength / 3)),
    "-----BEGIN ".repeat(Math.floor(hostileLength / 11)),
    "://a:".repeat(hostileLength / 5),
    "://a:/".repeat(Math.floor(hostileLength / 6)),
    "bearer ".repeat(Math.floor(hostileLength / 7)),
    "basic aaaa ".repeat(Math.floor(hostileLength / 11)),
    "AA00 ".repeat(hostileLength / 5),
    "00:".repeat(Math.floor(hostileLength / 3)),
    "?a=%41".repeat(Math.floor(hostileLength / 6)),
    "-ey".repeat(Math.floor(hostileLength / 3)),
    "ey-".repeat(Math.floor(hostileLength / 3)),
    "-M".repeat(hostileLength / 2),
    `[INFO] ${'{\\"id\\":0}'.repeat(hostileLength / 10)}`,
    "a%2B".repeat(hostileLength / 4),
    "cookie: ".repeat(hostileLength / 8),
    'password="\\'.repeat(hostileLength / 11),
    "token=[{".repeat(hostileLength / 8),
    "--token ".repeat(hostileLength / 8),
    `secret=${")".repeat(hostileLength)}`,
    "pwd:".repeat(hostileLength / 4),
    "NINO AB123456C ".repeat(Math.floor(hostileLength / 15)),
    "123456.".repeat(Math.floor(hostileLength / 7)),
    "Q~".repeat(hostileLength / 2),
    "abc1Q~".repeat(Math.floor(hostileLength / 6)),
];

const kinds = [
    "email",
    "secret",
    "namedSecret",
    "phoneNumber",
    "nationalId",
] as const;
const nationalIdCountries: NationalIdCountryType[] = [
    ...(["BE", "BG", "BR", "CA", "CH", "CL", "CN", "EE", "ES", "FI"] as const),
    ...(["FR", "GB", "IT", "LT", "MX", "NL", "NO", "PL", "RO", "SE"] as const),
    ...(["TR", "ZA"] as const),
];
const detector = redactPackage.createValueDetector({
    kind: "name",
    values: ["a".repeat(100), "a a", "1", "[a](", "Jane Doe"],
});

/** Each export that does not take the bare text, called with it. */
const calls: Record<string, (text: string) => unknown> = {
    createRedactionStream: (text) =>
        drain(
            redactPackage.createRedactionStream({
                kinds: [...kinds],
                detectors: [detector],
                nationalIdCountries,
            }).stream,
            text,
        ),
    createValueDetector: (text) => detector.find(text),
    redactSecrets: (text) =>
        redactPackage.redactSecrets({ text, isFindingNamedSecrets: true }),
    createRestorationStream: (text) =>
        drain(redactPackage.createRestorationStream({ vault: {} }), text),
    redactObject: (text) =>
        redactPackage.redactObject({
            value: { note: text },
            phoneCountries: ["IN"],
            kinds: [...kinds],
        }),
    redactText: (text) => {
        redactPackage.redactText({
            text,
            phoneCountries: ["IN"],
            nationalIdCountries,
        });
        redactPackage.redactText({
            text,
            kinds: ["namedSecret"],
            detectors: [detector],
        });
    },
    restoreText: (text) => redactPackage.restoreText({ text, vault: {} }),
};

/** Writes the text through a stream in chunks and reads it to the end. */
async function drain(
    stream: TransformStream<string, string>,
    text: string,
): Promise<void> {
    const source = new ReadableStream<string>({
        start: (controller) => {
            for (let index = 0; index < text.length; index += 1000) {
                controller.enqueue(text.slice(index, index + 1000));
            }
            controller.close();
        },
    });
    await source.pipeThrough(stream).pipeTo(new WritableStream());
}

const functionNames = Object.entries(redactPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        async (name) => {
            const call =
                calls[name] ??
                (
                    redactPackage as unknown as Record<
                        string,
                        (text: string) => unknown
                    >
                )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                await call(text);
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
        60_000,
    );
});

describe("hostile input, many names in one run", () => {
    // Long enough that reading a run again for each name takes far too long.
    it.each([
        'pwd=pwd="x"',
        'token=a?token="b"',
        'auth=auth=\\"x\\"',
        "authorization: Bearer x ",
    ])(
        "reads 400,000 characters of %j in time",
        (piece) => {
            const text = piece.repeat(Math.ceil(400_000 / piece.length));
            const started = performance.now();
            redactPackage.redactSecrets({ text, isFindingNamedSecrets: true });

            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        },
        60_000,
    );
});
