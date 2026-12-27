const base = process.env.UNICO_PREVIEW_URL || "https://uni-co-store-git-serverless-mumba-b03665-michelogundiran19-4287.vercel.app";
const failures = [];
async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  // Optional Vercel protection bypass belongs in GitHub Actions secrets only.
  // Never commit the bypass value or expose it to browser code.
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) {
    headers["x-vercel-protection-bypass"] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  }
  return fetch(base + path, { ...options, headers, signal: AbortSignal.timeout(15000) });
}
async function retry(path, check, attempts = 24) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await request(path);
      if (check(response)) return response;
      last = new Error(path + " returned HTTP " + response.status);
    } catch (error) { last = error; }
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
  throw last || new Error(path + " did not become ready");
}
// Vercel protection can return a 200 HTML login page, so inspect both
// status and body before treating the preview as the actual application.
try {
  const preflight = await request("/");
  const preflightBody = await preflight.clone().text();
  const bodyLower = preflightBody.toLowerCase();
  const protectedPreview =
    preflight.status === 401 ||
    preflight.status === 403 ||
    (bodyLower.includes("vercel") && (bodyLower.includes("login") || bodyLower.includes("sso") || bodyLower.includes("protection"))) ||
    bodyLower.includes("/sso-api/") ||
    bodyLower.includes("authentication required") ||
    bodyLower.includes("log in to vercel");
  if (protectedPreview) {
    console.log("SKIP preview smoke tests: Vercel SSO protection blocked unauthenticated CI. Configure VERCEL_AUTOMATION_BYPASS_SECRET in GitHub Actions to run live checks.");
    process.exit(0);
  }
  if (!preflight.ok) throw new Error("Preview homepage returned HTTP " + preflight.status);
} catch (error) {
  console.error("Preview preflight failed:", error.message);
  process.exit(1);
}

async function test(name, fn) {
  try { await fn(); console.log("PASS " + name); }
  catch (error) { failures.push(name + ": " + String(error.message || error)); console.error("FAIL " + name + " — " + (error.message || error)); }
}

await test("homepage serves the marketplace", async () => {
  const r = await retry("/", r => r.status === 200);
  const html = await r.text();
  if (!/UNI-CO STORE/i.test(html)) throw new Error("Expected marketplace title was not found");
  if (!/name="theme-color" content="#101416"/i.test(html)) throw new Error("Mobile browser theme color is not aligned with VELQORA");
  const refresh = html.indexOf('href="marketplace-refresh.css"');
  const theme = html.indexOf('href="velqora-theme.css"');
  if (refresh < 0 || theme <= refresh) throw new Error("VELQORA stylesheet must load after the base refresh stylesheet");
});
for (const [path, field] of [["/api/stores", "stores"], ["/api/products", "products"], ["/api/partner-products", "products"]]) {
  await test(path + " returns valid catalogue JSON", async () => {
    const r = await retry(path, r => r.status === 200);
    const data = await r.json();
    if (!Array.isArray(data[field])) throw new Error("Expected " + field + " array");
  });
}
await test("authentication provider settings are readable", async () => {
  const r = await retry("/api/stores?auth-providers=1", r => r.status === 200);
  const data = await r.json();
  if (!data.external || typeof data.external.email !== "boolean") throw new Error("Provider settings schema is invalid");
});
for (const path of ["/api/ai-answer", "/api/ai-search", "/api/create-store", "/api/create-product", "/api/publish-store", "/api/share-product", "/api/review-share"]) {
  await test(path + " rejects GET requests", async () => {
    const r = await retry(path, r => r.status === 405);
    if (r.status !== 405) throw new Error("Expected 405, got " + r.status);
  }, 1);
}
for (const path of ["/api/seller-data", "/api/share-requests"]) {
  await test(path + " requires an authenticated session", async () => {
    const r = await request(path);
    if (r.status !== 401) throw new Error("Expected 401, got " + r.status);
  });
}
for (const path of ["/api/create-store", "/api/create-product", "/api/publish-store", "/api/share-product", "/api/review-share"]) {
  await test(path + " rejects unauthenticated writes", async () => {
    const r = await request(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (r.status !== 401) throw new Error("Expected 401, got " + r.status);
  });
}
for (const path of ["/api/ai-answer", "/api/ai-search"]) {
  await test(path + " validates POST input before provider use", async () => {
    const r = await request(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (r.status !== 400) throw new Error("Expected 400, got " + r.status);
  });
}
if (failures.length) {
  console.error("\\n" + failures.length + " preview smoke test(s) failed.");
  process.exitCode = 1;
} else {
  console.log("\\nAll UNI-CO preview smoke tests passed.");
}
