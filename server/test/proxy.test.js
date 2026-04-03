import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";

async function withUpstream(handler, run) {
  const upstream = http.createServer(handler);
  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));

  const address = upstream.address();
  const upstreamOrigin = `http://127.0.0.1:${address.port}`;

  try {
    await run(upstreamOrigin);
  } finally {
    await new Promise((resolve, reject) => {
      upstream.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

function authCookie() {
  const token = jwt.sign({ sub: 1, username: "tester", role: "user" }, env.cookieSecret, {
    expiresIn: "8h"
  });
  return `session=${token}`;
}

test("GET / serves the login page without authentication", async () => {
  await withUpstream((req, res) => {
    res.setHeader("Content-Type", "text/plain");
    res.end("upstream ok");
  }, async (upstreamOrigin) => {
    const app = createApp({ upstreamOrigin, withBootstrap: false });

    const response = await request(app).get("/");

    assert.equal(response.status, 200);
    assert.match(response.headers["content-type"], /text\/html/);
    assert.match(response.text, /<h2>Login<\/h2>/);
  });
});

test("GET / forwards to upstream when authenticated", async () => {
  await withUpstream((req, res) => {
    res.setHeader("Content-Type", "text/plain");
    res.end(`forwarded:${req.method}:${req.url}`);
  }, async (upstreamOrigin) => {
    const app = createApp({ upstreamOrigin, withBootstrap: false });

    const response = await request(app).get("/").set("Cookie", authCookie());

    assert.equal(response.status, 200);
    assert.equal(response.text, "forwarded:GET:/");
  });
});

test("GET /mirror requires authentication", async () => {
  await withUpstream((req, res) => {
    res.setHeader("Content-Type", "text/plain");
    res.end("upstream ok");
  }, async (upstreamOrigin) => {
    const app = createApp({ upstreamOrigin, withBootstrap: false });

    const response = await request(app).get("/mirror");

    assert.equal(response.status, 401);
    assert.equal(response.body.message, "Authentication required");
  });
});

test("GET /mirror/path forwards and strips /mirror prefix", async () => {
  await withUpstream((req, res) => {
    res.setHeader("Content-Type", "text/plain");
    res.end(`path:${req.url}`);
  }, async (upstreamOrigin) => {
    const app = createApp({ upstreamOrigin, withBootstrap: false });

    const response = await request(app)
      .get("/mirror/demo?x=1")
      .set("Cookie", authCookie());

    assert.equal(response.status, 200);
    assert.equal(response.text, "path:/demo?x=1");
  });
});
