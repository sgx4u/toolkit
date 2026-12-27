import { describe, expect, it } from "vitest";
import { detectLanguage } from "./detect-language.js";

describe("detectLanguage", () => {
    it("returns undefined for short or empty text", () => {
        expect(detectLanguage("")).toBeUndefined();
        expect(detectLanguage("hi")).toBeUndefined();
        expect(detectLanguage("nine char")).toBeUndefined();
        expect(detectLanguage("ひらが")).toBeUndefined();
        expect(detectLanguage("123456789")).toBeUndefined();
        expect(detectLanguage("!!!!!!!!!!")).toBeUndefined();
    });

    it.each([
        {
            language: "en",
            text: "English Universal Declaration of Human Rights Preamble Whereas recognition of the inherent dignity and of the equal and inalienable rights of all members of the human family is the foundation of freedom, justice and peace in the world, Whereas disregard and contempt for human rights have resulted in barbarous acts which have outraged the conscience of mankind, and the advent of a world in which hu",
        },
        {
            language: "fr",
            text: "French Déclaration universelle des droits de l’homme Préambule Considérant que la reconnaissance de la dignité inhérente à tous les membres de la famille humaine et de leurs droits égaux et inaliénables constitue le fondement de la liberté, de la justice et de la paix dans le monde, Considérant que la méconnaissance et le mépris des droits de l’homme ont conduit à des actes de barbarie qui révolte",
        },
        {
            language: "de",
            text: "German, Standard (1996) Die Allgemeine Erklärung der Menschenrechte Präambel Da die Anerkennung der angeborenen Würde und der gleichen und unveräußerlichen Rechte aller Mitglieder der Gemeinschaft der Menschen die Grundlage von Freiheit, Gerechtigkeit und Frieden in der Welt bildet, da die Nichtanerkennung und Verachtung der Menschenrechte zu Akten der Barbarei geführt haben, die das Gewissen der ",
        },
        {
            language: "es",
            text: "Spanish Declaración Universal de Derechos Humanos Preámbulo Considerando que la libertad, la justicia y la paz en el mundo tienen por base el reconocimiento de la dignidad intrínseca y de los derechos iguales e inalienables de todos los miembros de la familia humana; Considerando que el desconocimiento y el menosprecio de los derechos humanos han originado actos de barbarie ultrajantes para la con",
        },
        {
            language: "it",
            text: "Italian DICHIARAZIONE UNIVERSALE DEI DIRITTI UMANI Preambolo Considerato che il riconoscimento della dignità inerente a tutti i membri della famiglia umana e dei loro diritti, uguali ed inalienabili, costituisce il fondamento della libertà, della giustizia e della pace nel mondo; Considerato che il disconoscimento e il disprezzo dei diritti umani hanno portato ad atti di barbarie che offendono la ",
        },
        {
            language: "pt",
            text: "Portuguese (Brazil) Declaração dos Direitos Humanos Preâmbulo Considerando que o reconhecimento da dignidade inerente a todos os membros da família humana e de seus direitos iguais e inalienáveis é o fundamento da liberdade, da justiça e da paz no mundo, Considerando que o desprezo e o desrespeito pelos direitos humanos resultaram em atos bárbaros que ultrajaram a consciência da Humanidade e que o",
        },
        {
            language: "nl",
            text: "Dutch UNIVERSELE VERKLARING VAN DE RECHTEN VAN DE MENS Preambule Overwegende, dat erkenning van de inherente waardigheid en van de gelijke en onvervreemdbare rechten van alle leden van de mensengemeenschap grondslag is voor de vrijheid, gerechtigheid en vrede in de wereld; Overwegende, dat terzijdestelling van en minachting voor de rechten van de mens geleid hebben tot barbaarse handelingen, die h",
        },
        {
            language: "sv",
            text: "Swedish ALLMÄN FÖRKLARING OM DE MÄNSKLIGA RÄTTIGHETERNA INLEDNING Enär erkännandet av det inneboende värdet hos alla medlemmar av människosläktet och av deras lika och oförytterliga rättigheter är grundvalen för frihet, rättvisa och fred i världen, enär ringaktning och förakt för de mänskliga rättigheterna lett till barbariska gärningar, som upprört mänsklighetens samvete, och enär skapandet av en",
        },
        {
            language: "da",
            text: "Danish VERDENSERKLÆRINGEN OM MENNESKERETTIGHEDERNE INDLEDNING Da anerkendelse af den mennesket iboende værdighed og af de lige og ufortabelige rettigheder for alle medlemmer af den menneskelige familie er grundlaget for frihed, retfærdighed og fred i verden, da tilsidesættelse af og foragt for menneskerettighederne har ført til barbariske handlinger, der har oprørt menneskehedens samvittighed, og ",
        },
        {
            language: "no",
            text: "Norwegian, Bokmål VERDENSERKLÆRINGEN OM MENNESKERETTIGHETENE INNLEDNING Da anerkjennelsen av menneskeverd og like og umistelige rettigheter for alle medlemmer av menneskeslekten er grunnlaget for frihet, rettferdighet og fred i verden, da tilsidesettelse av og forakt for menneskerettighetene har ført til barbariske handlinger som har rystet menneskehetens samvittighet, og da framveksten av en verd",
        },
        {
            language: "fi",
            text: "Finnish IHMISOIKEUKSIEN YLEISMAAILMALLINEN JULISTUS JOHDANTO Kun ihmiskunnan kaikkien jäsenten luonnollisen arvon ja heidän yhtäläisten ja luovuttamattomien oikeuksiensa tunnustaminen on vapauden, oikeudenmukaisuuden ja rauhan perustana maailmassa, kun ihmisoikeuksia on väheksytty tai ne on jätetty huomiota vaille, on tapahtunut raakalaistekoja, jotka ovat järkyttäneet ihmiskunnan omaatuntoa, ja k",
        },
        {
            language: "pl",
            text: "Polish POWSZECHNA DEKLARACJA PRAW CZŁOWIEKA Preambuła ZWAŻYWSZY, że uznanie przyrodzonej godności oraz równych i niezbywalnych praw wszystkich członków wspólnoty ludzkiej jest podstawą wolności, sprawiedliwości i pokoju świata, ZWAŻYWSZY, że nieposzanowanie i nieprzestrzeganie praw człowieka doprowadziło do aktów barbarzyństwa, które wstrząsnęły sumieniem ludzkości, i że ogłoszono uroczyście jako ",
        },
        {
            language: "cs",
            text: "Czech VŠEOBECNÁ DEKLARACE LIDSKÝCH PRÁV Úvod U vědomí toho, že uznání přirozené důstojnosti a rovných a nezcizitelných práv členů lidské rodiny je základem svobody, spravedlnosti a míru ve světě, že zneuznání lidských práv a pohrdání jimi vedlo k barbarským činům, urážejícím svědomí lidstva, a že vybudování světa, ve kterém lidé, zbavení strachu a nouze, se budou těšiti svobodě projevu a přesvědče",
        },
        {
            language: "hu",
            text: "Hungarian Az Emberi Jogok Egyetemes Nyilatkozata Bevezető Tekintettel arra, hogy az emberiség családja minden egyes tagja méltóságának, valamint egyenlő és elidegeníthetetlen jogainak elismerése alkotja a szabadság, az igazság és a béke alapját a világon, Tekintettel arra, hogy az emberi jogok el nem ismerése és semmibevevése az emberiség lelkiismeretét fellázító barbár cselekményekhez vezetett, é",
        },
        {
            language: "ro",
            text: "Romanian (2006) DECLARAȚIA UNIVERSALĂ A DREPTURILOR OMULUI Preambul Considerând că recunoașterea demnității inerente tuturor membrilor familiei umane și a drepturilor lor egale și inalienabile constituie fundamentul libertății, dreptății și păcii în lume, Considerând că ignorarea și disprețuirea drepturilor omului au dus la acte de barbarie care revoltă conștiința omenirii și că făurirea unei lumi",
        },
        {
            language: "ru",
            text: "Russian Всеобщая декларация прав человека ПРЕАМБУЛА Принимая во внимание, что признание достоинства, присущего всем членам человеческой семьи, и равных и неотъемлемых прав их является основой свободы, справедливости и всеобщего мира; и принимая во внимание, что пренебрежение и презрение к правам человека привели к варварским актам, которые возмущают совесть человечества, и что создание такого мира",
        },
        {
            language: "uk",
            text: "Ukrainian ЗАГАЛЬНА ДЕКЛАРАЦІЯ ПРАВ ЛЮДИНІ ПРЕАМБУЛА Беручи до уваги, що визнання гідності, яка властива всім членам людської сім'ї, і рівних та невід'ємних їх прав є основою свободі, справедливості та загального миру; і беручи до уваги, що зневажання і нехтування правами людини призвели до варварських актів, які обурюють совість людства, і що створення такого світу, в якому люди будуть мати свобод",
        },
        {
            language: "el",
            text: "Greek (monotonic) ΟΙΚΟΥΜΕΝΙΚΗ ΔΙΑΚΗΡΥΞΗ ΓΙΑ ΤΑ ΑΝΘΡΩΠΙΝΑ ΔΙΚΑΙΩΜΑΤΑ ΠΡΟΟΙΜΙΟ Επειδή η αναγνώριση της αξιοπρέπειας, που είναι σύμφυτη σε όλα τα μέλη της ανθρώπινης οικογένειας, καθώς και των ίσων και αναπαλλοτρίωτων δικαιωμάτων τους αποτελεί το θεμέλιο της ελευθερίας, της δικαιοσύνης και της ειρήνης στον κόσμο. Επειδή η παραγνώριση και η περιφρόνηση των δικαιωμάτων του ανθρώπου οδήγησαν σε πράξεις ",
        },
        {
            language: "tr",
            text: "Turkish İnsan hakları evrensel beyannamesi Önsöz İnsanlık ailesinin bütün üyelerinde bulunan haysiyetin ve bunların eşit ve devir kabul etmez haklarının tanınması hususunun, hürriyetin, adaletin ve dünya barışının temeli olmasına, İnsan haklarının tanınmaması ve hor görülmesinin insanlık vicdanını isyana sevkeden vahşiliklere sebep olmuş bulunmasına, dehşetten ve yoksulluktan kurtulmuş insanların,",
        },
        {
            language: "ar",
            text: "Arabic, Standard الإعلان العالمي لحقوق الإنسان الديباجة لمّا كان الاعتراف بالكرامة المتأصلة في جميع أعضاء الأسرة البشرية وبحقوقهم المتساوية الثابتة هو أساس الحرية والعدل والسلام في العالم. ولما كان تناسي حقوق الإنسان وازدراؤها قد أفضيا إلى أعمال همجية آذت الضمير الإنساني. وكان غاية ما يرنو إليه عامة البشر انبثاق عالم يتمتع فيه الفرد بحرية القول والعقيدة ويتحرر من الفزع والفاقة. ولما كان من الضروري",
        },
        {
            language: "hi",
            text: "Hindi मानव अधिकारों की सार्वभौम घोषणा प्रस्तावना चूंकि मानव परिवार के सभी सदस्यों के जन्मजात गौरव और समान तथा अविच्छिन्न अधिकार की स्वीकृति ही विश्व-शान्ति, न्याय और स्वतन्त्रता की बुनियाद है, चूंकि मानव अधिकारों के प्रति उपेक्षा और घृणा के फलस्वरूप ही ऐसे बर्बर कार्य हुए जिनसे मनुष्य की आत्मा पर अत्याचार किया गया, चूंकि एक ऐसी विश्व-व्यवस्था की उस स्थापना को ( जिसमें लोगों को भाषण और धर्म की आज़ाद",
        },
        {
            language: "ja",
            text: "Japanese 『世界人権宣言』 〈前文〉 人類社会のすべての構成員の固有の尊厳と平等で譲ることのできない権利とを承認することは、世界における自由、正義及び平和の基礎であるので、 人権の無視及び軽侮が、人類の良心を踏みにじった野蛮行為をもたらし、言論及び信仰の自由が受けられ、恐怖及び欠乏のない世界の到来が、一般の人々の最高の願望として宣言されたので、 人間が専制と圧迫とに対する最後の手段として反逆に訴えることがないようにするためには、法の支配によって人権を保護することが肝要であるので、 諸国間の友好関係の発展を促進することが肝要であるので、国際連合の諸国民は、国連憲章において、基本的人権、人間の尊厳及び価値並びに男女の同権についての信念を再確認し、かつ、一層大きな自由のうちで社会的進歩と生活水準の向上とを促進することを決意したので、 加盟国は、国際連合と協力して、人権及び基本的自由の普遍",
        },
        {
            language: "ko",
            text: "Korean 세 계 인 권 선 언 전 문 모든 인류 구성원의 천부의 존엄성과 동등하고 양도할 수 없는 권리를 인정하는 것이 세계의 자유, 정의 및 평화의 기초이며, 인권에 대한 무시와 경멸이 인류의 양심을 격분시키는 만행을 초래하였으며, 인간이 언론과 신앙의 자유, 그리고 공포와 결핍으로부터의 자유를 누릴 수 있는 세계의 도래가 모든 사람들의 지고한 열망으로서 천명되어 왔으며, 인간이 폭정과 억압에 대항하는 마지막 수단으로서 반란을 일으키도록 강요받지 않으려면, 법에 의한 통치에 의하여 인권이 보호되어야 하는 것이 필수적이며, 국가간에 우호관계의 발전을 증진하는 것이 필수적이며, 국제연합의 모든 사람들은 그 헌장에서 기본적 인권, 인간의 존엄과 가치, 그리고 남녀의 동등한 권리에 대한 신념을 재확인하였으며,",
        },
        {
            language: "zh",
            text: "Chinese, Mandarin (Simplified) 世界人权宣言 序言 鉴于对人类家庭所有成员的固有尊严及其平等的和不移的权利的承认,乃是世界自由、正义与和平的基础, 鉴于对人权的无视和侮蔑已发展为野蛮暴行,这些暴行玷污了人类的良心,而一个人人享有言论和信仰自由并免予恐惧和匮乏的世界的来临,已被宣布为普通人民的最高愿望, 鉴于为使人类不致迫不得已铤而走险对暴政和压迫进行反叛,有必要使人权受法治的保护, 鉴于有必要促进各国间友好关系的发展, 鉴于各联合国国家的人民已在联合国宪章中重申他们对基本人权、人格尊严和价值以及男女平等权利的信念,并决心促成较大自由中的社会进步和生活水平的改善, 鉴于各会员国业已誓愿同联合国合作以促进对人权和基本自由的普遍尊重和遵行, 鉴于对这些权利和自由的普遍了解对于这个誓愿的充分实现具有很大的重要性, 因此现在,大会,发布这一世界人权宣言,作为所有人民和所",
        },
        {
            language: "vi",
            text: "Vietnamese Tuyên ngôn toàn thế giới về nhân quyền của Liên Hợp Quốc Lời nói đầu Với nhận thức rằng: Việc thừa nhận nhân phẩm vốn có, các quyền bình đẳng và không thể tách rời của mọi thành viên trong gia đình nhân loại là cơ sở cho tự do, công bằng và hoà bình trên thế giới, Sự xâm phạm và coi thường nhân quyền đã dẫn đến những hành động tàn b",
        },
        {
            language: "th",
            text: "Thai ปฏิญญาสากลว่าด้วยสิทธิมนุษยชน คำปรารภ โดยที่การยอมรับนับถือเกียรติศักดิ์ประจำตัว และสิทธิเท่าเทียมกันและโอนมิได้ของบรรดา สมาชิก ทั้ง หลายแห่งครอบครัว มนุษย์เป็นหลักมูลเหตุแห่งอิสรภาพ ความยุติธรรม และสันติภาพในโลก โดยที่การไม่นำพาและการเหยียดหยามต่อสิทธิมนุษยชน ยังผลให้มีการหระทำอันป่าเถื่อน ซี่งเป็นการละเมิดมโนธรรมของมนุษยชาติอย่างร้ายแรง และใต้[ได้]มีการประกาศว่า ปณิธานสูงสุดของสามัญชนได้แก่",
        },
        {
            language: "ms",
            text: "Indonesian Pernyataan Umum tentang Hak-Hak Asasi Manusia Mukadimah Menimbang bahwa pengakuan atas martabat alamiah dan hak-hak yang sama dan mutlak dari semua anggota keluarga manusia adalah dasar kemerdekaan, keadilan dan perdamaian di dunia, Menimbang bahwa mengabaikan dan memandang rendah hak-hak asasi manusia telah mengakibatkan perbuatan-perbuatan bengis yang menimbulkan rasa kemarahan hati n",
        },
        {
            language: "hr",
            text: "Gde se nalazi najbliža prodavnica, želeo bih da kupim hleb i mleko",
        },
        {
            language: "he",
            text: "Hebrew הכרזה לכל באי עולם בדבר זכויות האדם הואיל והכרה בכבוד הטבעי אשר לכל בני משפחת האדם ובזכויותיהם השוות והבלתי נפקעות הוא יסוד החופש, הצדק והשלום בעולם. הואיל והזלזול בזכויות האדם וביזוין הבשילו מעשים פראיים שפגעו קשה במצפונה של האנושות; ובנין עולם, שבו ייהנו כל יצורי אנוש מחירות הדיבור והאמונה ומן החירות מפחד וממחסור, הוכרז כראש שאיפותיו של כל אדם. הואיל והכרח חיוני הוא שזכויות האדם תהיינה מו",
        },
    ])("detects $language", ({ language, text }) => {
        const result = detectLanguage(text);
        expect(result?.language).toBe(language);
        expect(result?.confidence).toBeGreaterThan(0);
        expect(result?.confidence).toBeLessThanOrEqual(1);
    });

    it.each([
        ["All human beings are born free and equal", "en"],
        ["Todos los seres humanos nacen libres", "es"],
        ["Tous les êtres humains naissent libres", "fr"],
        ["Alle Menschen sind frei geboren", "de"],
        ["Привет, как дела?", "ru"],
        ["你好世界", "zh"],
        ["안녕하세요", "ko"],
        ["don’t you think it’s fine", "en"],
        ["ខ្ញុំស្រឡាញ់អ្នក", "km"],
        ["මම ඔබට ආදරෙයි", "si"],
    ])("detects a short text: %s", (text, language) => {
        expect(detectLanguage(text)?.language).toBe(language);
    });

    it("gives no language for an unknown script", () => {
        expect(detectLanguage("ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾ")).toBeUndefined();
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(detectLanguage("word ".repeat(20_000))?.language).toBe("en");
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("gives undefined when two languages tie", () => {
        expect(detectLanguage("Hello world")).toBeUndefined();
    });

    it("gives decomposed text and either apostrophe one answer", () => {
        for (const text of [
            "Je préfère être à côté de la fenêtre",
            "Příliš žluťoučký kůň úpěl ďábelské ódy",
            "모든 인간은 태어날 때부터 자유롭다",
            "L’été, c’est l’heure d’aller à la plage",
        ]) {
            const composed = detectLanguage(text.replaceAll("’", "'"));
            expect(detectLanguage(text.normalize("NFD"))).toEqual(composed);
        }
    });

    it("chooses among the languages it is given", () => {
        const text = "Hello world";
        expect(detectLanguage(text)).toBeUndefined();
        for (const languages of [
            ["en", "fr"],
            ["fr-CA", "en-US"],
        ]) {
            expect(detectLanguage({ text, languages })?.language).toBe("en");
        }
        expect(detectLanguage({ text, languages: [] })).toBeUndefined();
    });

    it.each([
        ["අද කාලගුණය හොඳයි අපි උද්‍යානයට යමු Google", "si"],
        ["අද කාලගුණය හොඳයි අපි උද්‍යානයට යමු ok", "si"],
        ["ថ្ងៃនេះអាកាសធាតុល្អណាស់ យើងនឹងទៅសួនច្បារ Facebook", "km"],
        ["ދިވެހި ބަހަކީ ދިވެހިރާއްޖޭގެ ރަސްމީ ބަހެވެ WhatsApp", "dv"],
        ["བོད་སྐད་ནི་བོད་པའི་སྐད་ཡིག་རེད། YouTube", "bo"],
        ["ဒီနေ့ရာသီဥတုကောင်းတယ် ကျွန်တော်တို့ ပန်းခြံသွားမယ် iPhone", "my"],
    ])("names the script of %s despite a Latin word", (text, language) => {
        const expected = { language, confidence: 1 };
        expect(detectLanguage(text)).toEqual(expected);
        expect(detectLanguage({ text, languages: ["en", language] })).toEqual(
            expected,
        );
    });

    it("reads the table language around a few letters of such a script", () => {
        const text = "The Khmer word ខ្មែរ is what people there call themselves";
        expect(detectLanguage(text)?.language).toBe("en");
    });

    it("keeps a language of one script inside the list", () => {
        const text = "មនុស្សទាំងអស់";
        expect(detectLanguage({ text, languages: ["km"] })?.language).toBe(
            "km",
        );
        expect(detectLanguage({ text, languages: ["en"] })).toBeUndefined();
    });

    it("refuses a language that it cannot detect", () => {
        expect(() =>
            detectLanguage({ text: "Halo dunia", languages: ["en", "id"] }),
        ).toThrow(/^detectLanguage: languages must hold only am, .*"id"$/);
    });

    it("reads the other tags of a language", () => {
        const text =
            "Jeg vet ikke hva jeg skal gjøre nå, men vi ses i morgen etter jobben";
        expect(
            detectLanguage({ text, languages: ["nb-NO", "da"] })?.language,
        ).toBe("no");
        for (const tag of ["nn", "iw", "fil"]) {
            expect(() =>
                detectLanguage({ text, languages: [tag] }),
            ).not.toThrow();
        }
    });

    it("takes the letter sequences from the first words only", () => {
        const english =
            "All human beings are born free and equal in dignity and rights. "
                .repeat(6)
                .slice(0, 360);
        const spanish = "Todos los seres humanos nacen libres e iguales. "
            .repeat(14)
            .slice(0, 640);

        expect(detectLanguage(english + spanish)).toEqual(
            detectLanguage(english),
        );
    });

    it("reads only the first 1,000 characters", () => {
        const english = "All human beings are born free and equal.";

        expect(detectLanguage(" ".repeat(900) + english)?.language).toBe("en");
        expect(detectLanguage(" ".repeat(1000) + english)).toBeUndefined();
    });
});
