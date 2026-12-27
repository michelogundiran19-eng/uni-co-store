import assert from "node:assert/strict";
import worker from "../cloudflare/unico-ai-gateway/worker.js";

const token = "unit-test-secret";
let modelCalls = 0;
const env = {
  UNICO_AI_TOKEN: token,
  AI: {
    async run(model, input) {
      modelCalls += 1;
      assert.equal(model, "@cf/zai-org/glm-4.7-flash");
      assert.ok(Array.isArray(input.messages));
      return { choices: [{ message: { content: "UNI-CO AI test answer." } }] };
    }
  }
};

function makeRequest({ method = "POST", tokenValue = token, query = "Hello UNI-CO", ip = "198.51.100.1", context = {} } = {}) {
  return new Request("https://gateway.test/", {
    method,
    headers: { "content-type": "application/json", "x-unico-ai-token": tokenValue, "cf-connecting-ip": ip },
    body: method === "POST" ? JSON.stringify({ query, context }) : undefined
  });
}

const methodResponse = await worker.fetch(makeRequest({ method: "GET" }), env);
assert.equal(methodResponse.status, 405, "GET must be rejected");

const authResponse = await worker.fetch(makeRequest({ tokenValue: "wrong-token" }), env);
assert.equal(authResponse.status, 401, "invalid gateway token must be rejected");

const invalidResponse = await worker.fetch(makeRequest({ query: " " }), env);
assert.equal(invalidResponse.status, 400, "empty query must be rejected");

const validResponse = await worker.fetch(makeRequest({
  ip: "198.51.100.10",
  context: { web: { sources: [
    { title: "Secure source", url: "https://example.com", summary: "Verified context." },
    { title: "Unsafe source", url: "http://example.com", summary: "Must be removed." }
  ] } }
}), env);
assert.equal(validResponse.status, 200, "valid request must return an answer");
const validData = await validResponse.json();
assert.equal(validData.answer, "UNI-CO AI test answer.");
assert.equal(validData.sources.length, 1, "only HTTPS sources should be returned");

for (let i = 0; i < 20; i++) {
  const response = await worker.fetch(makeRequest({ ip: "198.51.100.20" }), env);
  assert.equal(response.status, 200, "first 20 requests in a minute should be allowed");
}
const limitedResponse = await worker.fetch(makeRequest({ ip: "198.51.100.20" }), env);
assert.equal(limitedResponse.status, 429, "21st request in a minute should be rate limited");
assert.ok(modelCalls >= 21, "valid requests should invoke the AI binding");

console.log("UNI-CO AI gateway unit tests passed.");
