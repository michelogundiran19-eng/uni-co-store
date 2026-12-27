import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [feed, app, html] = await Promise.all([
  readFile(new URL("../api/partner-products.js", import.meta.url), "utf8"),
  readFile(new URL("../app.js", import.meta.url), "utf8"),
  readFile(new URL("../index.html", import.meta.url), "utf8")
]);

assert.match(feed, /url\.protocol === 'https:'/);
assert.match(feed, /!url\.username && !url\.password/);
assert.match(feed, /!url\.port \|\| url\.port === '443'/);
assert.match(feed, /localhost.*metadata/s);
assert.match(feed, /redirect: 'manual'/, "partner feed fetches must not follow redirects");
assert.match(feed, /MAX_FEED_BYTES/);
assert.match(feed, /reader\.cancel\(\)/, "oversized streaming responses must be cancelled");
assert.match(feed, /MAX_PARTNERS = 20/);
assert.match(app, /Never reshuffle on each visit/);
assert.doesNotMatch(app, /Math\.random\(\)/, "catalogue order must be stable");
assert.match(html, /<option value="featured">Featured order<\/option>/);

console.log("PASS partner feed security and stable catalogue ordering checks");
