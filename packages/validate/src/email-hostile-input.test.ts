import { describe, expect, it } from "vitest";
import * as emailTopic from "./topics/email.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;
/** One case makes a call per text, so together they need more than the default. */
const caseTimeoutMs = 30_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
    "\n".repeat(hostileLength),
    "\n ".repeat(hostileLength / 2),
    "a,".repeat(hostileLength / 2),
    '"\\'.repeat(hostileLength / 2),
    "<a".repeat(hostileLength / 2),
    "On 1 wrote\n".repeat(10_000),
    "From: a\n".repeat(12_500),
    `Op 1 ${"schreef ".repeat(12_500)}`,
    `${"-".repeat(hostileLength)}x`,
    `[${":".repeat(hostileLength)}`,
    "a:".repeat(hostileLength / 2),
    `x${"\n ".repeat(hostileLength / 2)}`,
    `${'a\\"'.repeat(33_000)}"b`,
    `Sent from my iPhone${" 1".repeat(hostileLength / 2)} x`,
    "--\n".repeat(hostileLength / 3),
    "--\n\n\n\n\n\n".repeat(hostileLength / 8),
    "Re: ".repeat(hostileLength / 4),
    "[a] ".repeat(hostileLength / 4),
    `Re[${"1".repeat(hostileLength)}`,
    "<a@b>".repeat(hostileLength / 5),
    `<${"a".repeat(hostileLength)}<mailto:b>>`,
    "<a<mailto:".repeat(hostileLength / 10),
    "@".repeat(hostileLength) + " x",
    "a@b.co,".repeat(hostileLength / 7),
    Array.from({ length: 10_000 }, (_, index) => `a${index}@b.co`).join(),
    `${" ".repeat(hostileLength / 2)}\n>q\n${"\n".repeat(hostileLength / 2)}`,
];

const functionNames = Object.entries(emailTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        (name) => {
            const call = (
                emailTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                const argument = buildArgument(name, text);
                expect(() => call(argument)).not.toThrow();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
        caseTimeoutMs,
    );

    // Long enough that work growing with the square of the pairs passes the limit.
    it(
        "normalizeEmailSubject finishes 200,000 alternating tags and marks",
        () => {
            const subject = "[a]re:".repeat(200_000);
            const started = performance.now();

            const result = emailTopic.normalizeEmailSubject(subject);

            expect(performance.now() - started).toBeLessThan(timeLimitMs);
            expect(result).toBe("[a] ".repeat(200_000).trimEnd());
        },
        caseTimeoutMs,
    );

    // Long enough that work growing with the square of the labels passes the limit.
    it.each([
        ["isDisposableEmail", emailTopic.isDisposableEmail],
        ["isFreeEmailProvider", emailTopic.isFreeEmailProvider],
    ])(
        "%s finishes an address with 200,000 domain labels",
        (_, check) => {
            const address = `u@${"a.".repeat(200_000)}com`;
            const started = performance.now();

            expect(check(address)).toBe(false);
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        },
        caseTimeoutMs,
    );
});

/** The argument of an export with the hostile text in every text of it. */
function buildArgument(name: string, text: string): unknown {
    if (name === "formatEmailAddress") {
        return { name: text, address: "a@b.co" };
    }
    if (name === "getAutomatedEmailType") {
        return { [text]: text, "auto-submitted": text };
    }
    if (name === "formatEmailReply") {
        return {
            from: text,
            to: text,
            cc: text,
            replyTo: text,
            subject: text,
            messageId: text,
            references: text,
            inReplyTo: text,
            ownAddresses: [text],
            replyAll: true,
        };
    }

    return text;
}
