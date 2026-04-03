import { Router } from "express";
import httpProxy from "http-proxy";
import { env } from "../config/env.js";
import { requireAuth } from "../middleware/auth.js";

export function createProxyRouter({ upstreamOrigin = env.upstreamOrigin } = {}) {
  const router = Router();

  const proxy = httpProxy.createProxyServer({
    target: upstreamOrigin,
    changeOrigin: true,
    secure: false,
    ignorePath: false,
    xfwd: true,
    ws: false,
    proxyTimeout: 10000,
    timeout: 10000
  });

  proxy.on("error", (_err, req, res) => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json" });
    }
    res.end(JSON.stringify({ message: "Unable to reach local upstream service" }));
  });

  router.all("*", requireAuth, (req, res) => {
    req.url = req.originalUrl.replace(/^\/mirror/, "") || "/";
    proxy.web(req, res);
  });

  return router;
}

export default createProxyRouter;
