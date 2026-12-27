/**
 * Browser names with the text that carries their version, tried in order:
 * most browsers also claim to be Chrome and Safari.
 */
export const browserPatterns: readonly (readonly [string, RegExp])[] = [
    ["Edge", /\b(?:Edg|Edge|EdgA|EdgiOS)\/([\d.]+)/],
    ["Opera", /\b(?:OPR|OPiOS|OPT|Opera)\/([\d.]+)/],
    ["Samsung Internet", /\bSamsungBrowser\/([\d.]+)/],
    ["UC Browser", /\bUCBrowser\/([\d.]+)/],
    ["Yandex Browser", /\bYaBrowser\/([\d.]+)/],
    ["Vivaldi", /\bVivaldi\/([\d.]+)/],
    ["Silk", /\bSilk\/([\d.]+)/],
    ["Firefox", /\b(?:Firefox|FxiOS)\/([\d.]+)/],
    ["Chromium", /\bChromium\/([\d.]+)/],
    ["Chrome", /(?:\bChrome|\bCriOS|HeadlessChrome)\/([\d.]+)/],
    ["Safari", /\bVersion\/([\d.]+)(?: Mobile\/\w+)? Safari\//],
    ["Internet Explorer", /(?:\bMSIE |\bTrident\/[^)]{0,80}\brv:)([\d.]+)/],
];

/** Operating systems, tried in order, with the text that carries a version. */
export const operatingSystemPatterns: readonly (readonly [string, RegExp])[] = [
    // An iPad and an iPhone also claim to be "like Mac OS X".
    ["iOS", /\b(?:iPhone|iPad|iPod)\b(?:[^)]{0,80}? OS (\d+(?:_\d+)*))?/],
    ["Android", /\bAndroid\b(?: (\d+(?:\.\d+)*))?/],
    ["Windows", /\bWindows(?: NT (\d+\.\d+))?/],
    ["macOS", /\bMac OS X(?: (\d+(?:[._]\d+)*))?/],
    ["ChromeOS", /\bCrOS\b(?: \w+ (\d+(?:\.\d+)*))?/],
    ["Linux", /\bLinux\b/],
];

/** The marketing version of each Windows NT version. */
export const windowsVersions: Readonly<Record<string, string>> = {
    "10.0": "10",
    "6.3": "8.1",
    "6.2": "8",
    "6.1": "7",
    "6.0": "Vista",
    "5.1": "XP",
};

/**
 * Words of crawlers, link previews, monitors and command line clients.
 * `Cubot` is a phone maker, not a bot.
 */
export const botPattern: RegExp =
    /(?<!cu)bot(?:\b|_)|crawl|spider|slurp|mediapartners|apis-google|google-inspectiontool|facebookexternalhit|whatsapp\/|ia_archiver|chatgpt-user|claude-web|meta-external|aiohttp\/|headlesschrome|lighthouse|pingdom|^(?:curl|wget|python-requests|python-urllib|python-httpx|go-http-client|java|libwww-perl|apache-httpclient|postmanruntime|node-fetch|undici|deno|bun|axios)\b|^node$/i;
