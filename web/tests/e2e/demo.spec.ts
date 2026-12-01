import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";

const terminal = (page: import("@playwright/test").Page) => page.locator(".terminal__log");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(terminal(page)).toContainText("T main");
});

test("runs nm on the first sample when the page opens", async ({ page }) => {
  await expect(page.locator(".explain")).toContainText("hello · 34 symbols");
  await expect(page.locator(".t-status").first()).toContainText("exit 0");
});

test("runs a suggested command and explains the file header", async ({ page }) => {
  await page.getByRole("group", { name: "Example commands" }).getByRole("button", { name: "objdump -f hello32" }).click();
  await expect(terminal(page)).toContainText("file format elf32-i386");
  await expect(page.locator(".explain")).toContainText("i386");
  await expect(page.locator(".explain")).toContainText("HAS_SYMS");
});

test("types a command and explains the error", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Command" });
  await input.fill("nm notes.txt");
  await input.press("Enter");
  await expect(terminal(page)).toContainText("my_nm: notes.txt: file format not recognized");
  await expect(page.locator(".explain")).toContainText("Not a valid ELF file");
});

test("completes file names with Tab", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Command" });
  await input.fill("nm libg");
  await input.press("Tab");
  await expect(input).toHaveValue("nm libgreet.");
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
  expect(requests.filter((method) => method !== "GET")).toEqual([]);
});

test("fits small screens without horizontal scrolling", async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("keeps working when the network drops after loading", async ({ page }) => {
  await page.route("**/*", (route) => route.abort());
  await page.getByRole("region", { name: "Files" }).getByRole("button", { name: "objdump -f libgreet.a" }).click();
  await expect(terminal(page)).toContainText("In archive libgreet.a:");
  await expect(terminal(page)).not.toContainText("could not start");
});

test("runs a file action and guides a file name typed alone", async ({ page }) => {
  await page.getByRole("region", { name: "Files" }).getByRole("button", { name: "nm libgreet.a" }).click();
  await expect(terminal(page)).toContainText("farewell.o:");
  const input = page.getByRole("textbox", { name: "Command" });
  await input.fill("hello32");
  await input.press("Enter");
  await expect(terminal(page)).toContainText("hello32: this is a file, not a command. Try nm hello32");
});
