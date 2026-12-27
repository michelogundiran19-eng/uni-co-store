import assert from "node:assert/strict";
import answerHandler from "../api/ai-answer.js";
import searchHandler from "../api/ai-search.js";

function responseRecorder() {
  return {
    code: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; }
  };
}
function request(method, body, ip) {
  return { method, body, headers: { "x-forwarded-for": ip || "203.0.113.10" } };
}

const originalFetch = globalThis.fetch;
const originalGatewayUrl = process.env.UNICO_AI_GATEWAY_URL;
const originalGatewayToken = process.env.UNICO_AI_GATEWAY_TOKEN;
const originalTavilyKey = process.env.TAVILY_API_KEY;

try {
  process.env.UNICO_AI_GATEWAY_URL = "https://gateway.example/";
  process.env.UNICO_AI_GATEWAY_TOKEN = "test-gateway-token";
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://gateway.example/");
    assert.equal(options.headers["x-unico-ai-token"], "test-gateway-token");
    const sent = JSON.parse(options.body);
    assert.equal(sent.query, "Hello from test");
    return new Response(JSON.stringify({ answer: "Hello from UNI-CO AI.", sources: [], model: "test-model" }), { status: 200 });
  };
  const answerRes = responseRecorder();
  await answerHandler(request("POST", { query: "Hello from test" }), answerRes);
  assert.equal(answerRes.code, 200);
  assert.equal(answerRes.body.answer, "Hello from UNI-CO AI.");

  const answerGet = responseRecorder();
  await answerHandler(request("GET", {}), answerGet);
  assert.equal(answerGet.code, 405);

  const answerInvalid = responseRecorder();
  await answerHandler(request("POST", {}), answerInvalid);
  assert.equal(answerInvalid.code, 400);

  delete process.env.UNICO_AI_GATEWAY_URL;
  const disconnected = responseRecorder();
  await answerHandler(request("POST", { query: "A valid question" }), disconnected);
  assert.equal(disconnected.code, 503);
  process.env.UNICO_AI_GATEWAY_URL = "https://gateway.example/";

  delete process.env.TAVILY_API_KEY;
  let searchMode = "keyless";
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://api.tavily.com/search");
    assert.equal(options.headers["X-Tavily-Access-Mode"], "keyless");
    assert.equal(options.headers.Authorization, undefined);
    searchMode = "keyless";
    return new Response(JSON.stringify({
      answer: "Search answer.",
      results: [{ title: "Example source", url: "https://example.com", content: "Source excerpt." }]
    }), { status: 200 });
  };
  const keylessRes = responseRecorder();
  await searchHandler(request("POST", { query: "UNI-CO test search" }, "203.0.113.20"), keylessRes);
  assert.equal(keylessRes.code, 200);
  assert.equal(keylessRes.body.access_mode, "keyless");
  assert.equal(keylessRes.body.results.length, 1);
  assert.equal(searchMode, "keyless");

  process.env.TAVILY_API_KEY = "test-tavily-key";
  globalThis.fetch = async (url, options) => {
    assert.equal(options.headers.Authorization, "Bearer test-tavily-key");
    assert.equal(options.headers["X-Tavily-Access-Mode"], undefined);
    assert.equal(JSON.parse(options.body).api_key, undefined, "Tavily key must never be placed in the JSON body");
    return new Response(JSON.stringify({ answer: "Authenticated search.", results: [] }), { status: 200 });
  };
  const keyedRes = responseRecorder();
  await searchHandler(request("POST", { query: "Authenticated search test" }, "203.0.113.21"), keyedRes);
  assert.equal(keyedRes.code, 200);
  assert.equal(keyedRes.body.access_mode, "authenticated");

  const searchGet = responseRecorder();
  await searchHandler(request("GET", {}), searchGet);
  assert.equal(searchGet.code, 405);

  const searchInvalid = responseRecorder();
  await searchHandler(request("POST", {}), searchInvalid);
  assert.equal(searchInvalid.code, 400);

  console.log("UNI-CO AI route tests passed.");
} finally {
  globalThis.fetch = originalFetch;
  if (originalGatewayUrl === undefined) delete process.env.UNICO_AI_GATEWAY_URL; else process.env.UNICO_AI_GATEWAY_URL = originalGatewayUrl;
  if (originalGatewayToken === undefined) delete process.env.UNICO_AI_GATEWAY_TOKEN; else process.env.UNICO_AI_GATEWAY_TOKEN = originalGatewayToken;
  if (originalTavilyKey === undefined) delete process.env.TAVILY_API_KEY; else process.env.TAVILY_API_KEY = originalTavilyKey;
}
