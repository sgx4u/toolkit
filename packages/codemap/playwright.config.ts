import { defineConfig } from "@playwright/test";
import type { PlaywrightTestConfig } from "@playwright/test";

/**
 * The browser test of the page that `codemap build` writes.
 *
 * It is not part of `pnpm test`, because it needs a browser:
 * `pnpm exec playwright install chromium` downloads one. The page is opened
 * from disk, as its readers do, so there is no web server.
 */
const playwrightConfig: PlaywrightTestConfig = defineConfig({
    testDir: "e2e",
    testMatch: "*.e2e.ts",
    outputDir: "test-results",
    reporter: "list",
    forbidOnly: true,
    use: {
        browserName: "chromium",
        viewport: { width: 1500, height: 900 },
        screenshot: "only-on-failure",
    },
});

export default playwrightConfig;
