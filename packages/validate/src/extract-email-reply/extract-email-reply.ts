/** The line a mail program puts above the quoted message, by language. */
const attributions = [
    /^On\b.*\bwrote\s?:$/,
    /^Am\b.*\bschrieb\b.*:$/,
    /^Le\b.*\ba écrit\s?:$/,
    /^El\b.*\bescribió\s?:$/,
    /^Il\b.*\bha scritto\s?:$/,
    /^Em\b.*\bescreveu\s?:$/,
    /^Op\b.*\b(?:schreef\b.*|geschreven\s?):$/,
];
/** A date with its year, which a mail program always writes in that line. */
const fullDate = /\b(?:19|20)\d\d\b|\b\d{1,2}([./-])\d{1,2}\1\d{2}\b/;
/** A time, a sender's address or the comma after the year. */
const senderDetail = /\d:\d\d|@|\b(?:19|20)\d\d\s?,/;
/** A second line that holds only the verb of a wrapped attribution. */
const wrappedVerb =
    /^(?:wrote|a écrit|écrit|escribió|ha scritto|escreveu|geschreven)\s?:$/;
/** The most lines a signature below a `--` without its space may have. */
const longestBareSignature = 10;

/** Longer lines are prose, and the limit keeps each pattern fast. */
const longestAttribution = 300;

/** A `-----Original Message-----` or forwarded message line. */
const separator =
    /^-{2,}\s*(?:Original Message|Forwarded message|Ursprüngliche Nachricht|Message d['’]origine|Mensaje original|Messaggio originale|Mensagem original|Oorspronkelijk bericht)\s*-{2,}$/i;

/** The line Apple Mail puts above the header block of a forwarded message. */
const forwardIntro = /^Begin forwarded message:$/i;

/** The labels of a quoted header block, such as `From:` or `*Sent:*`. */
const fromLabel = /^\*?(?:From|Von|De|Da|Van)\s?:/;
const sentLabel =
    /^\*?(?:Sent|Date|Gesendet|Datum|Envoyé|Enviado(?: el| em)?|Enviada em|Fecha|Inviato|Data|Verzonden)\s?:/;
const subjectLabel =
    /^\*?(?:Subject|Betreff|Objet|Asunto|Oggetto|Assunto|Onderwerp)\s?:/;

/** The device names a phone signature starts with. */
const devices =
    "iPhone|iPad|iPod|Android|Samsung|Galaxy|BlackBerry|Huawei|Pixel|Xiaomi|OnePlus|Verizon|Windows Phone";
/** The words that can follow a device name, such as a model. */
const modelWords = /* @__PURE__ */ (() =>
    `${devices}|Pro|Max|Plus|Ultra|Mini|Air|SE|XR|XS|X|Note|Tab|Fold|Flip|Wireless|Mobile|LTE|smartphone|phone|tablet|device|[a-z]?\\d{1,4}[a-z]?\\+?`)();

/** The line a phone adds below a message. */
const phoneSignatures = /* @__PURE__ */ (() => [
    new RegExp(
        `^Sent from my (?:(?:${devices})(?:,? (?:${modelWords})(?![\\w+]))*|phone|mobile(?: phone| device)?)\\.?$`,
        "i",
    ),
    /^(?:Get|Sent from) Outlook for (?:iOS|Android|Mac)(?: ?[<([]?https?:\/\/[^\s<>]+[>)\]]?)?$/i,
    /^Sent from Mail(?: ?[<([]?https?:\/\/[^\s<>]+[>)\]]?)? for Windows(?: \d+)?$/i,
    /^(?:Von meinem (?:iPhone|iPad) gesendet|Envoyé de mon (?:iPhone|iPad)|Enviado desde mi (?:iPhone|iPad)|Inviato da(?:l mio)? (?:iPhone|iPad)|Enviado do meu (?:iPhone|iPad)|(?:Verzonden|Verstuurd) vanaf mijn (?:iPhone|iPad))\.?$/i,
])();

/**
 * Keeps what the sender of a plain-text email wrote and drops the rest of the
 * thread.
 *
 * Use it for a support ticket or a comment that is answered by email. It
 * removes:
 *
 * - lines that start with `>`, and keeps replies written between them
 * - the "On … wrote:" line, also when it is wrapped over two lines, in
 *   English, German, French, Spanish, Italian, Portuguese and Dutch
 * - everything from a quoted `From:` / `Sent:` / `Subject:` header block, an
 *   "Original Message" line or a forwarded message line
 * - everything from a "Begin forwarded message:" line above a header block
 * - everything from a `-- ` signature line, and from a `--` line with at most
 *   ten lines of text below it
 * - lines such as "Sent from my iPhone"
 *
 * A line that may be the sender's own words is kept, so some quoted text or a
 * signature can stay. An "On … wrote:" line needs a date with its year, and a
 * time, an address or a comma after the year. A header block has no blank line
 * in it, and `Sent:` and `Subject:` must be in the six lines below `From:`, so
 * a block with many wrapped recipients is kept. When no line below an "On …
 * wrote:" line starts with `>`, everything below it is dropped.
 *
 * @returns The reply with `\n` line breaks. The text as given when nothing is removed, or when nothing would be left.
 * @example
 * extractEmailReply("Yes, Friday works.\n\nOn 3 May 2026, Sam <sam@x.com> wrote:\n> Does Friday work?") // "Yes, Friday works."
 * extractEmailReply("> Lunch?\nSure.\n> Where?\nThe usual.") // "Sure.\nThe usual."
 * extractEmailReply("> Lunch?") // "> Lunch?"
 * @see {@link getAutomatedEmailType} Finds mail that no person wrote.
 */
export function extractEmailReply(text: string): string {
    const lines = text.split(/\r\n|\r|\n/);
    const trimmed = lines.map((line) => line.trim());
    const lastMarkIndex = trimmed
        .map((line) => line.startsWith(">"))
        .lastIndexOf(true);
    const kept: string[] = [];
    let isRemoved = false;
    let isGap = false;
    let isLastKeptBlank = false;

    for (let index = 0; index < lines.length; index += 1) {
        const line = trimmed[index]!;
        const attributionLines = countAttributionLines(trimmed, index);

        if (
            isSignatureStart(lines, trimmed, index) ||
            isQuoteStart(trimmed, index) ||
            (attributionLines > 0 && lastMarkIndex < index)
        ) {
            isRemoved = true;
            break;
        }

        if (
            attributionLines > 0 ||
            line.startsWith(">") ||
            phoneSignatures.some((pattern) => pattern.test(line))
        ) {
            isRemoved = true;
            isGap = true;
            index += Math.max(attributionLines - 1, 0);
            continue;
        }

        // A removed block leaves one blank line, not one on each side.
        if (isGap && line === "" && isLastKeptBlank) continue;

        if (line !== "") isGap = false;
        kept.push(lines[index]!);
        isLastKeptBlank = line === "";
    }

    const reply = trimBlankLines(kept);

    return isRemoved && reply !== "" ? reply : text;
}

/** How many lines from `index` form an "On … wrote:" line: 0, 1 or 2. */
function countAttributionLines(lines: string[], index: number): number {
    const first = lines[index]!;
    if (isAttribution(first)) return 1;

    const second = lines[index + 1];
    const canContinue = second?.endsWith(":") && !second.startsWith(">");
    if (!canContinue || /[.!?]$/.test(first)) return 0;
    // The second line is a whole attribution, so the first is the sender's.
    if (isAttribution(second!)) return 0;

    // A mail program wraps at the sender or right before the verb.
    const isWrapped =
        /[<>,]$/.test(first) ||
        second!.includes("@") ||
        wrappedVerb.test(second!);

    return isWrapped && isAttribution(`${first} ${second}`) ? 2 : 0;
}

/** Whether the signature of the sender starts at `index`. */
function isSignatureStart(
    lines: string[],
    trimmed: string[],
    index: number,
): boolean {
    const line = lines[index]!;
    if (line.trimEnd() !== "--") return false;
    if (line.startsWith("-- ")) return true;

    // Without its space the mark is also a divider, so only a short end counts.
    let count = 0;
    for (let next = index + 1; next < trimmed.length; next += 1) {
        const below = trimmed[next]!;
        if (below === "") continue;
        const isQuoted =
            below.startsWith(">") ||
            isQuoteStart(trimmed, next) ||
            countAttributionLines(trimmed, next) > 0;
        if (isQuoted) break;
        count += 1;
        if (count > longestBareSignature) return false;
    }

    return true;
}

/** Whether a quoted message with no `>` marks starts at `index`. */
function isQuoteStart(lines: string[], index: number): boolean {
    const line = lines[index]!;
    if (line.length <= longestAttribution && separator.test(line)) return true;

    // A line that introduces a header block is part of the block.
    if (/^_{10,}$/.test(line) || forwardIntro.test(line)) {
        let next = index + 1;
        while (lines[next] === "") next += 1;

        return fromLabel.test(lines[next] ?? "") && hasHeaders(lines, next);
    }

    return fromLabel.test(line) && hasHeaders(lines, index);
}

/** Whether a line is an "On … wrote:" line of a known language. */
function isAttribution(line: string): boolean {
    return (
        line.length <= longestAttribution &&
        fullDate.test(line) &&
        senderDetail.test(line) &&
        attributions.some((pattern) => pattern.test(line))
    );
}

/** Whether a date and a subject label follow the `From:` line at `index`. */
function hasHeaders(lines: string[], index: number): boolean {
    const near = lines.slice(index + 1, index + 7);
    const blank = near.indexOf("");
    const block = blank === -1 ? near : near.slice(0, blank);

    return (
        block.some((line) => sentLabel.test(line)) &&
        block.some((line) => subjectLabel.test(line))
    );
}

/** Joins the lines without the blank ones at the start and the white space at the end. */
function trimBlankLines(lines: string[]): string {
    const first = lines.findIndex((line) => line.trim() !== "");

    return first === -1 ? "" : lines.slice(first).join("\n").trimEnd();
}
