import { describe, expect, it } from "vitest";

import { countTokens } from "../count-tokens/count-tokens.js";
import { estimateTokenCount } from "./estimate-token-count.js";

// Every sample is written or generated here, with a fixed seed.
let seed = 7;

function random(limit: number): number {
    seed = (seed * 48271) % 2147483647;
    return seed % limit;
}
function pick<Item>(list: Item[]): Item {
    return list[random(list.length)]!;
}
function repeat<Item>(count: number, make: (index: number) => Item): Item[] {
    return Array.from({ length: count }, (_, index) => make(index));
}
function hex(length: number): string {
    return repeat(length, () => "0123456789abcdef"[random(16)]).join("");
}
function uuid(): string {
    return `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
}
function date(): string {
    return new Date(
        Date.UTC(2020, 0, 1) + random(100000000) * 1000,
    ).toISOString();
}
const names = [
    "Asha",
    "Ben",
    "Carla",
    "Dmitri",
    "Elena",
    "Farid",
    "Grace",
    "Hugo",
];
const records = repeat(30, (index) => ({
    id: 1000 + index,
    name: pick(names),
    isActive: random(2) === 1,
    score: random(10000) / 100,
    createdAt: date(),
    tags: [pick(["new", "vip", "trial"])],
}));

const proseSamples: Record<string, string> = {
    english: `The library opens at nine on weekdays and at ten on Saturdays. Members can borrow up to six books at a time, and each loan lasts three weeks. If nobody else is waiting for a book, you can renew it twice online or at the front desk. Late returns cost a small fee for each day, although the staff will usually waive it when you have a good reason. The reading room on the second floor is quiet, has plenty of natural light, and offers free wireless internet. Children are welcome in the ground floor corner, where volunteers read stories every Wednesday afternoon. We are always looking for people who would like to help, whether that means shelving returns, repairing damaged covers, or showing a neighbour how to search the catalogue.`,
    french: `La bibliothèque ouvre à neuf heures en semaine et à dix heures le samedi. Les membres peuvent emprunter jusqu'à six livres à la fois, et chaque prêt dure trois semaines. Si personne d'autre n'attend un ouvrage, vous pouvez le prolonger deux fois en ligne ou à l'accueil. Les retards coûtent une petite somme par jour, même si l'équipe y renonce souvent lorsque vous avez une bonne raison. La salle de lecture du deuxième étage est calme et très lumineuse.`,
    german: `Die Bibliothek öffnet werktags um neun Uhr und samstags um zehn Uhr. Mitglieder dürfen bis zu sechs Bücher gleichzeitig ausleihen, und jede Ausleihe dauert drei Wochen. Wenn niemand sonst auf ein Buch wartet, können Sie die Frist zweimal online oder an der Theke verlängern. Verspätete Rückgaben kosten eine kleine Gebühr pro Tag, obwohl die Mitarbeitenden bei einem guten Grund meistens darauf verzichten.`,
    spanish: `La biblioteca abre a las nueve entre semana y a las diez los sábados. Los socios pueden llevarse hasta seis libros a la vez, y cada préstamo dura tres semanas. Si nadie más está esperando un libro, puedes renovarlo dos veces por internet o en el mostrador. Las devoluciones tardías cuestan una pequeña cantidad por día, aunque el personal suele perdonarla cuando tienes un buen motivo.`,
    thai: `ห้องสมุดเปิดเวลาเก้าโมงเช้าในวันธรรมดาและสิบโมงเช้าในวันเสาร์ สมาชิกยืมหนังสือได้ครั้งละไม่เกินหกเล่ม และแต่ละเล่มยืมได้สามสัปดาห์`,
    greek: `Η βιβλιοθήκη ανοίγει στις εννέα τις καθημερινές και στις δέκα το Σάββατο. Τα μέλη μπορούν να δανειστούν έως έξι βιβλία τη φορά, και κάθε δανεισμός διαρκεί τρεις εβδομάδες.`,
    hebrew: `הספרייה נפתחת בתשע בימי חול ובעשר בשבת. חברים יכולים לשאול עד שישה ספרים בכל פעם, וכל השאלה נמשכת שלושה שבועות.`,
    bengali: `গ্রন্থাগারটি সপ্তাহের দিনগুলিতে নয়টায় এবং শনিবার দশটায় খোলে। সদস্যরা একবারে ছয়টি পর্যন্ত বই ধার নিতে পারেন, এবং প্রতিটি বই তিন সপ্তাহের জন্য দেওয়া হয়।`,
    tamil: `நூலகம் வார நாட்களில் ஒன்பது மணிக்கும் சனிக்கிழமை பத்து மணிக்கும் திறக்கிறது. உறுப்பினர்கள் ஒரே நேரத்தில் ஆறு புத்தகங்கள் வரை கடன் வாங்கலாம், ஒவ்வொன்றும் மூன்று வாரங்களுக்கு.`,
    russian: `Библиотека открывается в девять часов по будням и в десять по субботам. Читатели могут брать до шести книг одновременно, и каждая выдача длится три недели. Если книгу никто не ждёт, вы можете дважды продлить срок через сайт или на стойке. За просрочку берут небольшую плату за каждый день, хотя сотрудники часто прощают её, если у вас есть уважительная причина.`,
    hindi: `पुस्तकालय सप्ताह के दिनों में नौ बजे और शनिवार को दस बजे खुलता है। सदस्य एक बार में छह तक किताबें ले सकते हैं, और हर किताब तीन सप्ताह के लिए मिलती है। यदि कोई और उस किताब की प्रतीक्षा नहीं कर रहा है, तो आप उसे दो बार ऑनलाइन या काउंटर पर आगे बढ़ा सकते हैं। देर से लौटाने पर हर दिन का छोटा शुल्क लगता है।`,
    chinese: `图书馆工作日九点开门，星期六十点开门。会员一次最多可以借六本书，每次借期为三周。如果没有其他人在等这本书，您可以在网上或服务台续借两次。逾期归还每天收取少量费用，不过如果您有正当理由，工作人员通常会免除。二楼的阅览室很安静，采光很好，并提供免费无线网络。`,
    japanese: `図書館は平日は九時、土曜日は十時に開きます。会員は一度に六冊まで借りることができ、貸出期間は三週間です。ほかに待っている人がいなければ、オンラインまたはカウンターで二回まで延長できます。返却が遅れると一日ごとに少額の料金がかかりますが、正当な理由があれば職員が免除することもあります。`,
    arabic: `تفتح المكتبة أبوابها في التاسعة صباحا خلال أيام الأسبوع وفي العاشرة يوم السبت. يمكن للأعضاء استعارة ما يصل إلى ستة كتب في المرة الواحدة، وتستمر كل إعارة ثلاثة أسابيع. إذا لم يكن هناك من ينتظر الكتاب، يمكنك تجديده مرتين عبر الإنترنت أو في مكتب الاستقبال.`,
};

const dataSamples: Record<string, string> = {
    jsonPretty: JSON.stringify(records, undefined, 2),
    jsonCompact: JSON.stringify(records),
    csv: [
        "id,date,amount,quantity,total",
        ...repeat(60, (i) => {
            const amount = random(100000) / 100;
            const quantity = 1 + random(20);
            return `${i + 1},${date().slice(0, 10)},${amount},${quantity},${(amount * quantity).toFixed(2)}`;
        }),
    ].join("\n"),
    uuids: repeat(40, uuid).join("\n"),
    isoDates: repeat(40, date).join("\n"),
    urls: repeat(
        25,
        () =>
            `https://api.example.com/v2/users/${random(100000)}/orders?status=${pick(["open", "paid"])}&page=${random(50)}&sort=-createdAt&token=${hex(16)}`,
    ).join("\n"),
    base64: Buffer.from(repeat(900, () => random(256))).toString("base64"),
    logs: repeat(
        30,
        () =>
            `${date()} ${pick(["INFO", "WARN", "ERROR"])} [worker-${random(8)}] request ${pick(["GET", "POST"])} /api/items/${random(9999)} ${pick([200, 201, 404, 500])} in ${random(900)}ms ip=10.${random(255)}.${random(255)}.${random(255)}`,
    ).join("\n"),
    markdownTable: [
        "| Name | Role | Score | Joined |",
        "| --- | :---: | ---: | --- |",
        ...repeat(
            30,
            () =>
                `| ${pick(names)} | ${pick(["admin", "editor", "viewer"])} | ${random(100)} | ${date().slice(0, 10)} |`,
        ),
    ].join("\n"),
};

const codeSamples: Record<string, string> = {
    typescript: `import { readFile } from "node:fs/promises";

export type UserType = { id: string; email: string; createdAt: Date };

const MAX_RETRIES = 3;

export async function loadUsers(path: string): Promise<UserType[]> {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
        try {
            const content = await readFile(path, "utf8");
            const rows = JSON.parse(content) as Record<string, string>[];

            return rows
                .filter((row) => row.email?.includes("@"))
                .map((row) => ({ id: row.id!, email: row.email!.toLowerCase(), createdAt: new Date(row.createdAt!) }));
        } catch (error) {
            if (attempt === MAX_RETRIES) throw new Error(\`Could not read \${path}\`, { cause: error });
        }
    }

    return [];
}
`,
    python: `from dataclasses import dataclass, field


@dataclass
class Order:
    """An order with the lines a customer bought."""

    customer_id: int
    lines: list[tuple[str, int, float]] = field(default_factory=list)

    def add(self, sku: str, quantity: int, price: float) -> None:
        if quantity <= 0:
            raise ValueError(f"quantity must be positive, got {quantity}")
        self.lines.append((sku, quantity, price))

    @property
    def total(self) -> float:
        return round(sum(quantity * price for _, quantity, price in self.lines), 2)


if __name__ == "__main__":
    order = Order(customer_id=42)
    order.add("SKU-001", 2, 9.99)
    print(order.total)
`,
    css: `:root {
    --color-primary: #4f46e5;
    --spacing: 0.25rem;
}

.card {
    display: flex;
    flex-direction: column;
    gap: calc(var(--spacing) * 4);
    padding: 1.5rem 2rem;
    border: 1px solid rgba(0, 0, 0, 0.08);
    border-radius: 12px;
    box-shadow: 0 10px 25px -5px rgb(15 23 42 / 10%);
}

.card:hover > .card__title::after {
    content: " →";
    color: var(--color-primary);
}

@media (max-width: 768px) {
    .card { padding: 1rem; }
}
`,
    html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Order summary</title>
  </head>
  <body>
    <main class="container mx-auto px-4">
      <h1 id="title">Your order</h1>
      <table>
        <tr><th scope="col">Item</th><th scope="col">Price</th></tr>
        <tr><td>Notebook</td><td>$4.50</td></tr>
        <tr><td>Fountain pen</td><td>$23.00</td></tr>
      </table>
      <a href="/checkout?cart=8821" class="btn btn-primary">Check out</a>
    </main>
  </body>
</html>
`,
};

describe("estimateTokenCount", () => {
    it("gives 0 for an empty string", () => {
        expect(estimateTokenCount("")).toBe(0);
    });

    it("counts a leading U+0000 as a control character, not a repeat", () => {
        expect(estimateTokenCount("\0a")).toBe(2);
        expect(estimateTokenCount("\0a")).toBe(estimateTokenCount("\x01a"));
    });

    it("rounds the sum of the costs up", () => {
        expect(estimateTokenCount("a")).toBe(1);
        expect(estimateTokenCount("abcd")).toBe(1);
        expect(estimateTokenCount("abcde")).toBe(2);
    });

    it("counts a digit that starts a number higher than the ones after it", () => {
        expect(estimateTokenCount("1")).toBe(2);
        expect(estimateTokenCount("123456789")).toBe(4);
        expect(estimateTokenCount("1,2,3")).toBe(6);
        expect(estimateTokenCount("2026-12-23")).toBe(7);
    });

    it.each([
        ["a capital letter 0.35", "A".repeat(200), 70],
        ["a digit after the first 0.35", "1".repeat(201), 72],
        ["a tab 0.25", "a\t".repeat(200), 100],
        ["the same tab again 0.02", "\t".repeat(501), 11],
        ["a line feed 0.5", "a\n".repeat(200), 150],
        ["another line feed 0.3", "\n".repeat(201), 61],
        ["a carriage return 0.25, also when repeated", "\r".repeat(200), 50],
        ["a mark after a letter 0.8", "a.".repeat(200), 210],
        ["a mark after a mark 0.2", ".,".repeat(200), 81],
        ["the same mark again 0.05", "-".repeat(501), 26],
        ["a control character 0.8", "a\u0001".repeat(200), 210],
        ["a small letter after a digit 1.2", "1a".repeat(100), 240],
        ["a capital after a small letter 1.2", "aB".repeat(100), 145],
        ["a capital after a digit 1.2", "1A".repeat(100), 240],
    ])("costs %s", (_name, text, expected) => {
        expect(estimateTokenCount(text)).toBe(expected);
    });

    it("counts the token of a space or a tab before a digit", () => {
        expect(estimateTokenCount(" 1".repeat(10))).toBe(22);
        expect(estimateTokenCount("\t1".repeat(10))).toBe(22);
        expect(estimateTokenCount("\n1".repeat(10))).toBe(17);
    });

    it.each([
        ["digits with spaces", "1 2 3 4 5 6 7 8 9"],
        [
            "a list of numbers",
            repeat(300, (index) => (index * 37) % 1000).join(", "),
        ],
        [
            "a table of small numbers",
            repeat(40, (row) =>
                repeat(8, (column) => (row + column * 3) % 10).join(" "),
            ).join("\n"),
        ],
    ])("is not under the real count of %s", (_name, sample) => {
        expectRatio(sample, 1.35);
    });

    it("counts capitals after a small letter or a digit higher", () => {
        expect(estimateTokenCount("abcdefgh")).toBe(2);
        expect(estimateTokenCount("aBcDeFgH")).toBe(6);
        expect(estimateTokenCount("1a2b3c4d")).toBe(10);
    });

    it("counts marks, and a repeated mark very little", () => {
        expect(estimateTokenCount('{"a":1}')).toBe(5);
        expect(estimateTokenCount("-".repeat(80))).toBe(5);
    });

    it("counts repeated spaces very little", () => {
        expect(estimateTokenCount(" ".repeat(40))).toBe(2);
    });

    it("counts a CRLF line end much like a line feed", () => {
        expect(estimateTokenCount("ab\r\n".repeat(40))).toBe(50);
        expect(estimateTokenCount("ab\n".repeat(40))).toBe(40);
    });

    it("counts one token per non-ASCII character", () => {
        expect(estimateTokenCount("नमस्ते")).toBe(6);
        expect(estimateTokenCount("こんにちは")).toBe(5);
    });

    it("counts two tokens for a character outside the basic plane", () => {
        expect(estimateTokenCount("😀")).toBe(2);
        expect(estimateTokenCount("\uD83D")).toBe(1);
    });

    it("never counts fewer than for a text it starts or ends with", () => {
        const alphabet = Array.from("aZ19 \t\n\r.,é😀");
        const characters = repeat(400, () => pick(alphabet));
        for (const text of [characters, Array.from("9a..  \n\nbC10")]) {
            for (let length = 1; length < text.length; length += 1) {
                const whole = estimateTokenCount(text.join(""));
                const start = estimateTokenCount(
                    text.slice(0, length).join(""),
                );
                const end = estimateTokenCount(text.slice(length).join(""));
                expect(whole).toBeGreaterThanOrEqual(start);
                expect(whole).toBeGreaterThanOrEqual(end);
                expect(start).toBeGreaterThanOrEqual(1);
                expect(end).toBeGreaterThanOrEqual(1);
            }
        }
    });

    it.each(Object.entries({ ...dataSamples, ...codeSamples }))(
        "is close to the real count of %s",
        (_name, sample) => {
            expectRatio(sample, 1.35);
        },
    );

    it.each(["english", "french", "german", "spanish"])(
        "is close to the real count of %s prose",
        (language) => {
            expectRatio(proseSamples[language]!, 1.35);
        },
    );

    it.each([
        "russian",
        "hindi",
        "arabic",
        "thai",
        "greek",
        "hebrew",
        "bengali",
        "tamil",
    ])("is 2.3 to 3.4 times the real count of %s prose", (language) => {
        const sample = proseSamples[language]!;
        const ratio = estimateTokenCount(sample) / countTokens(sample);
        expect(ratio).toBeGreaterThanOrEqual(2.25);
        expect(ratio).toBeLessThanOrEqual(3.35);
    });

    it.each(["chinese", "japanese"])(
        "is about 30% over the real count of %s prose",
        (language) => {
            expectRatio(proseSamples[language]!, 1.35);
        },
    );
});

/** Expects the estimate from 1% under to `highest` times the exact count. */
function expectRatio(sample: string, highest: number): void {
    const ratio = estimateTokenCount(sample) / countTokens(sample);
    expect(ratio).toBeGreaterThanOrEqual(0.99);
    expect(ratio).toBeLessThanOrEqual(highest);
}
