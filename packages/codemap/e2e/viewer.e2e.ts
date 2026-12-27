import { expect, test } from "@playwright/test";
import { listDrawnNodes, openNode } from "./map-canvas.js";
import { buildShelfPage } from "./shelf-page.js";
import type { ShelfPageType } from "./shelf-page.js";

let shelf: ShelfPageType;
let problems: string[];

test.beforeAll(async () => {
    shelf = await buildShelfPage();
});

test.afterAll(async () => {
    await shelf.remove();
});

test.beforeEach(async ({ page }) => {
    problems = [];
    page.on("request", (request) => {
        const url = request.url();
        if (!url.startsWith("data:") && url.split("#")[0] !== shelf.address) {
            problems.push(`request: ${url}`);
        }
    });
    page.on("requestfailed", (request) => {
        problems.push(`failed request: ${request.url()}`);
    });
    page.on("console", (message) => {
        if (message.type() === "error" || message.type() === "warning") {
            problems.push(`console: ${message.text()}`);
        }
    });
    page.on("pageerror", (error) => {
        problems.push(`page error: ${error.message}`);
    });
});

test.afterEach(() => {
    expect(problems).toEqual([]);
});

test("the project shows its folders", async ({ page }) => {
    await page.goto(shelf.address);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("shelf");

    const ids = (await listDrawnNodes(page)).map((node) => node.id);
    expect(ids).toEqual(["dir:src"]);
});

test("a double-click goes inside, and the breadcrumb and Back go up", async ({
    page,
}, testInfo) => {
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    const current = breadcrumb.locator("[aria-current=page]");
    await page.goto(shelf.address);

    await openNode(page, "dir:src");
    await expect(current).toHaveText("src");

    await openNode(page, "dir:src/search");
    await expect(current).toHaveText("search");

    await openNode(page, "src/search/search.ts");
    await expect(current).toHaveText("search.ts");

    await page.screenshot({ path: testInfo.outputPath("file-layer.png") });

    const details = page.getByRole("complementary", { name: "Details" });
    await openNode(page, "src/search/search.ts#toWords");
    await expect(current).toHaveText("toWords");
    await expect(details).toContainText("Splits a query into lowercase words.");

    await breadcrumb.getByRole("link", { name: "src", exact: true }).click();
    await expect(current).toHaveText("src");

    await page.goBack();
    await expect(current).toHaveText("toWords");
});

test("search finds a word of a rule", async ({ page }) => {
    await page.goto(shelf.address);

    const search = page.getByRole("searchbox", { name: "Search" });
    await search.fill("dropped");
    await expect(page.locator("#find")).toContainText("toWords");

    await search.press("Enter");

    await expect(
        page.getByRole("complementary", { name: "Details" }),
    ).toContainText("Empty words are dropped.");
});

test("the callers dialog opens, and Escape closes it", async ({ page }) => {
    await page.goto(
        `${shelf.address}#src/search/search.ts&node=src/search/search.ts%23toWords`,
    );

    const button = page.getByRole("button", { name: /with summaries/u });
    await button.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
});

test("Tab reaches a node, and Enter selects it and then goes inside", async ({
    page,
}, testInfo) => {
    await page.goto(shelf.address);

    const node = page.getByRole("button", { name: "src, folder" });
    const details = page.getByRole("complementary", { name: "Details" });
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });

    for (
        let tabs = 0;
        tabs < 30 &&
        !(await node.evaluate((element) => element === document.activeElement));
        tabs += 1
    ) {
        await page.keyboard.press("Tab");
    }
    await expect(node).toBeFocused();
    await expect(node).toHaveAttribute("aria-pressed", "false");
    await page.screenshot({ path: testInfo.outputPath("node-focus.png") });

    await page.keyboard.press("Enter");
    await expect(node).toHaveAttribute("aria-pressed", "true");
    await expect(details.getByRole("heading", { name: "src" })).toBeVisible();
    await expect(node).toBeFocused();

    await page.keyboard.press("Space");
    await expect(breadcrumb.locator("[aria-current=page]")).toHaveText("src");
    expect((await listDrawnNodes(page)).map((item) => item.id)).not.toEqual([
        "dir:src",
    ]);
});
