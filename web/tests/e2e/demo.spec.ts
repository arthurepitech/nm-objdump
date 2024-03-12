import { expect, test, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

const terminal = (page: Page) => page.getByRole("log", { name: "Output" });
const explanations = (page: Page) => page.getByRole("region", { name: "What the output means" });
const filesPanel = (page: Page) => page.getByRole("region", { name: "Explore the files" });
const subjectLink = (page: Page) => page.getByRole("list", { name: "Elsewhere" }).getByRole("link").first();
const SUBJECT_URL = "https://github.com/Studio-17/Epitech-Subjects/blob/main/Semester-4/B-PSU-400/NmObjdump/NmObjdump/B-PSU-400_nm-objdump.pdf";

async function run(page: Page, command: string): Promise<void> {
  await page.getByRole("textbox", { name: "Command" }).fill(command);
  await page.getByRole("button", { name: "Run", exact: true }).click();
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

test.describe("once loaded", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(terminal(page)).toContainText("T main");
  });

  test("runs nm on the first sample when the page opens", async ({ page }) => {
    await expect(explanations(page)).toContainText("hello · 34 symbols");
    await expect(page.locator(".t-status").first()).toContainText("exit 0");
    await expect(page.getByRole("button", { name: "List what a program contains nm hello" })).toHaveAttribute("aria-current", "step");
  });

  test("runs a guided step and explains the file header", async ({ page }) => {
    const step = page.getByRole("button", { name: "Read the file header objdump -f hello32" });
    await step.click();
    await expect(terminal(page)).toContainText("file format elf32-i386");
    await expect(explanations(page)).toContainText("i386");
    await expect(explanations(page)).toContainText("HAS_SYMS");
    await expect(step).toHaveAttribute("aria-current", "step");
    await expect(page.getByRole("button", { name: /^List what a program contains/ })).not.toHaveAttribute("aria-current", "step");
  });

  test("explains an error and runs the suggested next command", async ({ page }) => {
    await run(page, "nm notes.txt");
    await expect(terminal(page)).toContainText("my_nm: notes.txt: file format not recognized");
    await expect(explanations(page)).toContainText("Not a valid ELF file");
    await expect(page.locator(".t-status").last()).toContainText("exit 84 · ");
    await expect(page.locator(".t-status").last()).toContainText("the subject's error status, GNU returns 1");
    await explanations(page).getByRole("button", { name: /^Run ?file notes\.txt$/ }).click();
    await expect(terminal(page)).toContainText("notes.txt: ASCII text");
  });

  test("guides an unknown command towards help", async ({ page }) => {
    await run(page, "gcc hello.c");
    await expect(explanations(page)).toContainText("Unknown command");
    await explanations(page).getByRole("button", { name: /^Run ?help$/ }).click();
    await expect(terminal(page)).toContainText("list the symbols of ELF files");
  });

  test("clears the screen and shows what to do next", async ({ page }) => {
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(terminal(page)).not.toContainText("T main");
    await expect(explanations(page)).toContainText("Nothing to explain yet");
    await explanations(page).getByRole("button", { name: /^Run ?nm hello$/ }).click();
    await expect(terminal(page)).toContainText("T main");
  });

  test("completes file names with Tab", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Command" });
    await input.fill("nm libg");
    await input.press("Tab");
    await expect(input).toHaveValue("nm libgreet.");
  });

  test("lets Tab leave the empty command field", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Command" });
    await input.focus();
    await input.press("Tab");
    await expect(page.getByRole("button", { name: "Run", exact: true })).toBeFocused();
  });

  test("highlights one symbol type from the legend", async ({ page }) => {
    await page.getByRole("button", { name: /^U Undefined/ }).click();
    await expect(page.locator(".t-block:last-of-type .is-match").first()).toContainText("U ");
  });

  test("inspects a file opened by the user, without uploading it", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.method()));
    const fixture = fileURLToPath(new URL("../../../tests/fixtures/bin/greet.o", import.meta.url));
    await page.locator('input[type="file"]').setInputFiles(fixture);
    await expect(terminal(page)).toContainText("greet.o.1: ELF 64-bit LSB relocatable");
    await expect(filesPanel(page).getByRole("group", { name: "Your files" }).getByRole("radio", { name: "greet.o.1" })).toBeChecked();
    expect(requests.filter((method) => method !== "GET")).toEqual([]);
  });

  test("fits the screen without horizontal scrolling", async ({ page }) => {
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test("keeps working when the network drops after loading", async ({ page }) => {
    await page.route("**/*", (route) => route.abort());
    await filesPanel(page).getByRole("radio", { name: "libgreet.a" }).check();
    await filesPanel(page).getByRole("button", { name: /^Header ?objdump -f libgreet\.a$/ }).click();
    await expect(terminal(page)).toContainText("In archive libgreet.a:");
    await expect(terminal(page)).not.toContainText("could not start");
  });

  test("runs a file action and guides a file name typed alone", async ({ page }) => {
    await filesPanel(page).getByRole("radio", { name: "libgreet.a" }).check();
    await filesPanel(page).getByRole("button", { name: /^Symbols ?nm libgreet\.a$/ }).click();
    await expect(terminal(page)).toContainText("farewell.o:");
    await run(page, "hello32");
    await expect(terminal(page)).toContainText("hello32: this is a file, not a command. Try nm hello32");
    await expect(explanations(page).getByRole("button", { name: /^Run ?nm hello32$/ })).toBeVisible();
  });

  test("offers only the commands that fit a text file", async ({ page }) => {
    await filesPanel(page).getByRole("radio", { name: "symbols.c" }).check();
    const actions = filesPanel(page).getByRole("group", { name: "Commands for symbols.c" }).getByRole("button");
    await expect(actions).toHaveText(["Readcat symbols.c", "Identifyfile symbols.c"]);
    await actions.first().click();
    await expect(terminal(page)).toContainText("undefined_function");
  });
});

test.describe("on a 360 px wide phone", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("never scrolls sideways: wide output scrolls inside the terminal", async ({ page }) => {
    await page.goto("/");
    await expect(terminal(page)).toContainText("T main");
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: /^See the raw bytes/ }).click();
    await expect(terminal(page)).toContainText("Contents of section .rodata:");
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    const output = await terminal(page).evaluate((element) => ({ scroll: element.scrollWidth, visible: element.clientWidth }));
    expect(output.scroll).toBeGreaterThan(output.visible);
  });

  test("shows only the icon of the Subject button, with its full name kept", async ({ page }) => {
    await page.goto("/");
    const box = await subjectLink(page).boundingBox();
    expect(box?.width).toBe(44);
    expect(box?.height).toBe(44);
    await expect(subjectLink(page)).toHaveAccessibleName("The Epitech subject: PDF in Studio-17/Epitech-Subjects on GitHub");
  });
});

test.describe("on a 360 px wide phone, whatever the fonts", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  // Fonts render wider on some systems: without the web fonts, the fallback must fit too.
  test("never scrolls sideways with the fallback fonts", async ({ page }) => {
    await page.route("**/*.woff2", (route) => route.abort());
    await page.goto("/");
    await expect(terminal(page)).toContainText("T main");
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    for (const link of await page.getByRole("list", { name: "Elsewhere" }).first().getByRole("link").all()) {
      const box = await link.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("while loading", () => {
  test("lists the samples in a stable order, whatever the network order", async ({ page }) => {
    // The first sample arrives last: it must still come first.
    await page.route("**/samples/hello", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      await route.continue();
    });
    await page.goto("/");
    await expect(terminal(page)).toContainText("T main");
    await expect(filesPanel(page).getByRole("radio").first()).toHaveAccessibleName("hello");
    await expect(filesPanel(page).getByRole("radio", { name: "hello", exact: true })).toBeChecked();
    await run(page, "ls");
    await expect(terminal(page).locator(".t-block").last().locator(".t-line").first()).toHaveText(/^hello /);
  });

  test("says what to do when the tools cannot be downloaded", async ({ page }) => {
    await page.route("**/*.wasm", (route) => route.abort());
    await page.goto("/");
    await expect(terminal(page)).toContainText("my_nm could not start");
    await expect(terminal(page)).toContainText("Check your connection, then reload the page.");
  });

  test("shows an actionable error when the demo cannot start", async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, "TextDecoder");
    });
    await page.goto("/");
    await expect(page.getByRole("alert")).toContainText("The demo could not start in this browser.");
    await expect(page.getByRole("alert")).toContainText("Reload the page to try again.");
  });
});

test("the header links to the source code and to LinkedIn, in a new tab", async ({ page }) => {
  await page.goto("/");
  const github = page.getByRole("link", { name: /Source code on GitHub/ });
  const linkedin = page.getByRole("link", { name: /on LinkedIn/ });
  await expect(github).toHaveAttribute("href", "https://github.com/arthurepitech/nm-objdump");
  await expect(linkedin).toHaveAttribute("href", "https://www.linkedin.com/in/arthur-dossantos-tech/");
  for (const link of [github, linkedin]) {
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const box = await link.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }
});

test.describe("the subject's rules", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("the header links to the subject first, in a new tab", async ({ page }) => {
    const link = subjectLink(page);
    await expect(link).toHaveAccessibleName("The Epitech subject: PDF in Studio-17/Epitech-Subjects on GitHub");
    await expect(link).toHaveAttribute("href", SUBJECT_URL);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect((await link.boundingBox())?.height).toBe(44);
  });

  test("comes first, before the playground, and links to the same subject", async ({ page }) => {
    const sections = await page.locator("main > .section").evaluateAll((elements) => elements.map((element) => element.id));
    expect(sections[0]).toBe("rules");
    expect(sections.indexOf("rules")).toBeLessThan(sections.indexOf("demo"));
    const read = page.getByRole("link", { name: "Read the subject" });
    await expect(read).toHaveAttribute("href", SUBJECT_URL);
    await expect(read).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("lists the forbidden functions the CI check refuses", async ({ page }) => {
    const forbidden = page.getByRole("list", { name: "Functions the check refuses" }).getByRole("listitem");
    await expect(forbidden).toContainText(["exec*", "fexecve", "system", "popen"]);
  });

  test("never shows a green state unless the recording proves this very build", async ({ page }) => {
    const check = page.locator("#subject-check .check");
    const state = await check.getAttribute("data-state");
    expect(["verified", "failed", "other-commit", "unknown-build", "missing"]).toContain(state);
    if (state === "verified") {
      await expect(check).toHaveClass(/check--ok/);
      await expect(check).toContainText("all authorized by the subject");
    } else {
      await expect(check).not.toHaveClass(/check--ok/);
      await expect(check.getByRole("link", { name: "See the checks of the latest commits" })).toHaveAttribute("target", "_blank");
    }
  });
});

test("keeps the header opaque over the content scrolling under it", async ({ page }) => {
  // The alpha of a computed colour: rgb(...) is opaque, rgba(..., a) is not.
  const alpha = (color: string) => Number(/rgba\([^)]*,\s*([\d.]+)\)/.exec(color)?.[1] ?? 1);
  for (const path of ["/", "/third-party.html"]) {
    await page.goto(path);
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForFunction(() => window.scrollY > 0);
    const header = await page.locator(".topbar").evaluate((bar) => ({
      background: getComputedStyle(bar).backgroundColor,
      onTop: document.elementFromPoint(window.innerWidth / 2, bar.getBoundingClientRect().bottom - 2)?.closest(".topbar") === bar,
    }));
    expect(alpha(header.background)).toBe(1);
    expect(header.onTop).toBe(true);
  }
  await page.goto("/");
  expect(alpha(await page.locator(".drop-overlay").evaluate((overlay) => getComputedStyle(overlay).backgroundColor))).toBe(1);
});

test.describe("third-party software", () => {
  const headerLinks = (page: Page) =>
    page.getByRole("list", { name: "Elsewhere" }).getByRole("link").evaluateAll((links) => links.map((link) => [link.getAttribute("href"), link.getAttribute("aria-label")]));

  test("the footer links to what the page ships, with the licence texts", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: "Third-party software" }).click();
    await expect(page).toHaveURL(/third-party\.html$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Third-party software");
    for (const name of ["Emscripten runtime", "musl libc", "@fontsource/jetbrains-mono", "vite"])
      await expect(page.getByRole("main").getByRole("link", { name, exact: true })).toBeVisible();
    await expect(page.locator("#emscripten-runtime pre")).toContainText("Permission is hereby granted");
    await expect(page.locator("#fontsource-jetbrains-mono pre")).toContainText("SIL OPEN FONT LICENSE");
  });

  test("renders the header with the home page's fonts, without a script", async ({ page }) => {
    const header = async (path: string) => {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      return page.locator(".brand__name").evaluate((name) => {
        const style = getComputedStyle(name);
        const loaded = [...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family.replace(/"/g, ""));
        return { family: style.fontFamily, size: style.fontSize, weight: style.fontWeight, width: name.getBoundingClientRect().width, inter: loaded.includes("Inter Variable") };
      });
    };
    const home = await header("/");
    expect(home.inter).toBe(true);
    expect(await header("/third-party.html")).toEqual(home);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => [...document.fonts].some((face) => face.family.replace(/"/g, "") === "JetBrains Mono" && face.status === "loaded"))).toBe(true);
    await expect(page.locator("script")).toHaveCount(0);
  });

  test("keeps the full header, and the back row under it at the left of the content", async ({ page }) => {
    await page.goto("/");
    const home = await headerLinks(page);
    await page.goto("/third-party.html");
    expect(await headerLinks(page)).toEqual(home);
    const back = page.getByRole("link", { name: "Back to the demo" });
    await expect(page.locator(".page > *").first()).toHaveClass("back-row");
    const [header, button, content] = await Promise.all([page.locator(".topbar").boundingBox(), back.boundingBox(), page.getByRole("main").boundingBox()]);
    expect(button?.x).toBe(content?.x);
    expect(button?.y).toBeGreaterThan((header?.y ?? 0) + (header?.height ?? 0));
    expect(button?.y).toBeLessThan(content?.y ?? 0);
    expect(button?.height).toBe(44);
    await back.click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("objdump");
  });
});

test.describe("third-party software on small screens", () => {
  for (const width of [360, 320]) {
    test.describe(`${width} px wide`, () => {
      test.use({ viewport: { width, height: 740 } });

      test("shows the header, the back row, and no sideways scrolling", async ({ page }) => {
        await page.goto("/third-party.html");
        for (const name of [/The Epitech subject/, /Source code on GitHub/, /on LinkedIn/]) await expect(page.getByRole("link", { name })).toBeVisible();
        const back = page.getByRole("link", { name: "Back to the demo" });
        await expect(back).toBeVisible();
        const box = await back.boundingBox();
        expect(box?.height).toBe(44);
        // Under 360 px only the icon shows, in a 44 px square; the name stays.
        if (width < 360) expect(box?.width).toBe(44);
        else await expect(back.getByText("Back", { exact: true })).toBeVisible();
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      });
    });
  }
});
