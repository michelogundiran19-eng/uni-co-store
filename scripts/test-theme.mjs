import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [index, refresh, velqora] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../marketplace-refresh.css", import.meta.url), "utf8"),
  readFile(new URL("../velqora-theme.css", import.meta.url), "utf8")
]);

const refreshLink = index.indexOf('href="marketplace-refresh.css"');
const themeLink = index.indexOf('href="velqora-theme.css"');
assert.ok(refreshLink >= 0 && themeLink > refreshLink, "VELQORA theme must load after the base refresh stylesheet");

const retiredPurple = [/#6755d9/i, /#5140c5/i, /#7969e5/i, /#4233a9/i, /#e9e6ff/i, /#dedaf9/i, /#b7aff2/i];
for (const pattern of retiredPurple) assert.equal(pattern.test(refresh), false, "retired purple palette remains in marketplace-refresh.css: " + pattern);

assert.match(velqora, /:focus-visible[\s\S]{0,240}rgba\(190,215,200/i, "focus-visible styling must use the muted-sage palette");
assert.match(velqora, /-webkit-tap-highlight-color:\s*transparent/i, "mobile tap highlight must remain transparent");
console.log("UNI-CO VELQORA theme checks passed.");
