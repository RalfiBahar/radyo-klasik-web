import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/listener-token/route.ts";

// Isolated process. Only synthetic credentials and a stubbed upstream.
test("exchange only with the configured server and never forward upstream details", async t => {
  delete process.env.LISTENER_TOKEN_SECRET;
  delete process.env.NEXT_PUBLIC_REHEARSAL;
  process.env.NEXT_PUBLIC_API_URL = "https://private.example.invalid";
  const exchange = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url.href, "https://private.example.invalid/auth/generate_token");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    assert.deepEqual(JSON.parse(options.body), { shared_secret: "synthetic" });
    return Response.json({ access_token: "example", extra: "private" });
  });
  assert.equal((await POST()).status,503);
  process.env.LISTENER_TOKEN_SECRET="synthetic";
  process.env.NEXT_PUBLIC_API_URL="http://private.example.invalid";
  assert.equal((await POST()).status,503);
  assert.equal(exchange.mock.callCount(),0);
  process.env.NEXT_PUBLIC_API_URL="https://private.example.invalid";
  const response=await POST();
  assert.equal(response.headers.get("cache-control"),"no-store");
  assert.deepEqual(await response.json(),{access_token:"example"});
  exchange.mock.mockImplementation(async()=>Response.json({message:"private"},{status:401}));
  const failure=await POST();
  assert.equal(failure.status,502);
  assert.equal(await failure.text(),"");
  exchange.mock.mockImplementation(async()=>{throw Error("timeout")});
  assert.equal((await POST()).status,502);
});
