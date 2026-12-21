import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const env = { ...process.env };
delete env.APIFY_TOKEN;

const child = spawn(process.execPath, ["dist/index.js"], {
  env,
  stdio: ["pipe", "pipe", "pipe"],
});

let buffer = "";
const responses = new Map();

child.stdout.on("data", (chunk) => {
  buffer += chunk.toString("utf8");
  const lines = buffer.split(/\r?\n/);
  buffer = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.trim()) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined) responses.set(msg.id, msg);
  }
});

function send(obj) {
  child.stdin.write(`${JSON.stringify(obj)}\n`);
}

async function waitFor(id, timeoutMs = 4000) {
  const start = Date.now();
  while (!responses.has(id)) {
    if (Date.now() - start > timeoutMs) throw new Error(`Timeout waiting for id=${id}`);
    await new Promise((r) => setTimeout(r, 25));
  }
  return responses.get(id);
}

try {
  send({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "smoke", version: "1.0.0" },
    },
  });
  const initRes = await waitFor(1);
  assert.ok(initRes.result?.serverInfo?.name === "datakraft-mcp");
  assert.equal(initRes.result?.serverInfo?.version, "0.1.1");

  send({ jsonrpc: "2.0", method: "notifications/initialized" });
  send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  const listRes = await waitFor(2);
  const tools = listRes.result?.tools ?? [];
  const toolNames = tools.map((t) => t.name).sort();
  assert.deepEqual(toolNames, [
    "enrich_website_contacts",
    "find_youtube_channel_emails",
    "scrape_company_ats_jobs",
  ]);
  for (const tool of tools) {
    assert.ok(tool.annotations?.title, `Missing annotations.title on ${tool.name}`);
    assert.equal(tool.annotations?.readOnlyHint, true, `Expected readOnlyHint=true on ${tool.name}`);
    assert.equal(tool.annotations?.destructiveHint, false, `Expected destructiveHint=false on ${tool.name}`);
    assert.equal(tool.annotations?.idempotentHint, true, `Expected idempotentHint=true on ${tool.name}`);
    assert.equal(tool.annotations?.openWorldHint, true, `Expected openWorldHint=true on ${tool.name}`);
  }

  send({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "enrich_website_contacts", arguments: { startUrls: ["apify.com"] } },
  });
  const callRes = await waitFor(3);
  assert.equal(callRes.result?.isError, true);
  assert.match(callRes.result?.content?.[0]?.text ?? "", /APIFY_TOKEN/);

  console.log("MCP_SMOKE_OK (3 tools + annotations verified)");
} finally {
  child.kill();
}
