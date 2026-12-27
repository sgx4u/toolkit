import { describe, expect, it } from "vitest";
import { formatCount } from "../format-count/format-count.js";
import { isPlural } from "../is-plural/is-plural.js";
import { isSingular } from "../is-singular/is-singular.js";
import { pluralize } from "../pluralize/pluralize.js";
import { singularize } from "../singularize/singularize.js";

describe("inflection of a name", () => {
    it.each([
        ["userMovie", "userMovies"],
        ["UserMovie", "UserMovies"],
        ["user_cookie", "user_cookies"],
        ["sessionCookie", "sessionCookies"],
        ["order_box", "order_boxes"],
        ["ORDER_BOX", "ORDER_BOXES"],
        ["userAlias", "userAliases"],
        ["userGas", "userGases"],
        ["userMenu", "userMenus"],
        ["user_menu", "user_menus"],
        ["userPerson", "userPeople"],
        ["userID", "userIDs"],
        ["userOS", "userOSes"],
        ["userDNA", "userDNAs"],
        ["userCPU", "userCPUs"],
        ["vitaminC", "vitaminCs"],
        ["HTTPAlias", "HTTPAliases"],
        ["md5Hash", "md5Hashes"],
        ["sortBy", "sortBys"],
        ["sort_by", "sort_bys"],
        ["vCPU", "vCPUs"],
        ["vGPU", "vGPUs"],
        ["iGPU", "iGPUs"],
        ["eGPU", "eGPUs"],
        ["dGPU", "dGPUs"],
        ["pCPU", "pCPUs"],
        ["max_vcpu", "max_vcpus"],
        ["virtual vCPU", "virtual vCPUs"],
        ["man-of-war", "men-of-war"],
    ])("inflects %s and %s", (singular, plural) => {
        expect(pluralize(singular)).toBe(plural);
        expect(pluralize(plural)).toBe(plural);
        expect(singularize(plural)).toBe(singular);
        expect(singularize(singular)).toBe(singular);
        expect(isPlural(plural)).toBe(true);
        expect(isPlural(singular)).toBe(false);
        expect(isSingular(singular)).toBe(true);
        expect(isSingular(plural)).toBe(false);
    });

    it.each(["DevOps", "userFeedback", "user_metadata"])(
        "keeps the unchanging %s",
        (word) => {
            expect(singularize(word)).toBe(word);
            expect(pluralize(word)).toBe(word);
            expect(isSingular(word)).toBe(true);
            expect(isPlural(word)).toBe(true);
        },
    );

    it.each(["SaaS", "PaaS", "iOS", "macOS", "SOS"])(
        "keeps the acronym %s whole",
        (word) => {
            expect(singularize(word)).toBe(word);
            expect(singularize(pluralize(word))).toBe(word);
        },
    );

    it("counts a name", () => {
        expect(formatCount({ text: "vCPUs", count: 4 })).toBe("4 vCPUs");
        expect(formatCount({ text: "vCPUs", count: 1 })).toBe("1 vCPU");
    });
});
