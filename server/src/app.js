import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env, isProd } from "./config/env.js";
import { bootstrapAdmin } from "./db/database.js";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { getRequestUser } from "./middleware/auth.js";
import { createProxyRouter } from "./routes/proxy.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

function renderLoginPage({ error = "", username = "" } = {}) {
  const escapedError = String(error)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const escapedUsername = String(username)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Port Forward Login</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f3efe8;
        --panel: rgba(255, 252, 247, 0.94);
        --panel-border: rgba(122, 86, 55, 0.16);
        --text: #1b130e;
        --muted: #6f6257;
        --accent: #b04a1f;
        --accent-strong: #8f3713;
        --accent-soft: rgba(176, 74, 31, 0.14);
        --error-bg: rgba(160, 27, 27, 0.09);
        --error-border: rgba(160, 27, 27, 0.22);
        --error-text: #831b1b;
        --shadow: 0 30px 80px rgba(56, 34, 19, 0.14);
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        min-height: 100vh;
        font-family: "Avenir Next", "Segoe UI", sans-serif;
        color: var(--text);
        background:
          radial-gradient(circle at top left, rgba(210, 141, 91, 0.22), transparent 28%),
          radial-gradient(circle at bottom right, rgba(61, 124, 108, 0.16), transparent 24%),
          linear-gradient(180deg, #f6f2eb 0%, #ebe4da 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }

      .shell {
        width: min(960px, 100%);
        display: grid;
        grid-template-columns: 1.1fr 0.9fr;
        background: var(--panel);
        border: 1px solid var(--panel-border);
        border-radius: 28px;
        overflow: hidden;
        box-shadow: var(--shadow);
        backdrop-filter: blur(14px);
      }

      .hero {
        padding: 56px 48px;
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.38), rgba(255, 255, 255, 0.06)),
          linear-gradient(135deg, #f4d6bb 0%, #efd8c8 45%, #d3e3dc 100%);
        position: relative;
      }

      .hero::after {
        content: "";
        position: absolute;
        inset: auto 34px 28px auto;
        width: 160px;
        height: 160px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.32);
        filter: blur(6px);
      }

      .eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.45);
        color: #5b4130;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      h1 {
        margin: 24px 0 16px;
        font-size: clamp(2.4rem, 5vw, 4.2rem);
        line-height: 0.96;
        letter-spacing: -0.05em;
      }

      .lead {
        max-width: 34rem;
        margin: 0;
        color: #594d44;
        font-size: 1.05rem;
        line-height: 1.7;
      }

      .points {
        display: grid;
        gap: 14px;
        margin-top: 34px;
      }

      .point {
        display: flex;
        gap: 12px;
        align-items: flex-start;
      }

      .point-mark {
        width: 12px;
        height: 12px;
        border-radius: 999px;
        background: var(--accent);
        margin-top: 8px;
        box-shadow: 0 0 0 6px var(--accent-soft);
      }

      .point strong {
        display: block;
        margin-bottom: 4px;
        font-size: 0.95rem;
      }

      .point span {
        color: var(--muted);
        line-height: 1.55;
      }

      .panel {
        padding: 40px 34px;
        display: flex;
        flex-direction: column;
        justify-content: center;
      }

      .panel-card {
        background: rgba(255, 255, 255, 0.78);
        border: 1px solid rgba(131, 104, 80, 0.14);
        border-radius: 22px;
        padding: 28px;
      }

      .panel-card h2 {
        margin: 0 0 10px;
        font-size: 1.55rem;
      }

      .panel-card p {
        margin: 0 0 22px;
        color: var(--muted);
        line-height: 1.6;
      }

      .error {
        display: ${escapedError ? "block" : "none"};
        margin: 0 0 18px;
        padding: 12px 14px;
        border-radius: 14px;
        border: 1px solid var(--error-border);
        background: var(--error-bg);
        color: var(--error-text);
        font-size: 0.95rem;
      }

      form {
        display: grid;
        gap: 16px;
      }

      label {
        display: grid;
        gap: 8px;
        font-size: 0.92rem;
        font-weight: 600;
      }

      input {
        width: 100%;
        border: 1px solid rgba(110, 96, 85, 0.2);
        border-radius: 14px;
        padding: 14px 15px;
        font: inherit;
        color: var(--text);
        background: rgba(255, 255, 255, 0.94);
        transition: border-color 140ms ease, box-shadow 140ms ease, transform 140ms ease;
      }

      input:focus {
        outline: none;
        border-color: rgba(176, 74, 31, 0.55);
        box-shadow: 0 0 0 4px rgba(176, 74, 31, 0.12);
        transform: translateY(-1px);
      }

      button {
        appearance: none;
        border: 0;
        border-radius: 14px;
        padding: 14px 18px;
        font: inherit;
        font-weight: 700;
        color: #fff7f3;
        background: linear-gradient(135deg, var(--accent), var(--accent-strong));
        cursor: pointer;
        transition: transform 140ms ease, box-shadow 140ms ease, opacity 140ms ease;
        box-shadow: 0 18px 32px rgba(176, 74, 31, 0.22);
      }

      button:hover {
        transform: translateY(-1px);
      }

      button:disabled {
        opacity: 0.72;
        cursor: wait;
      }

      .meta {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        margin-top: 18px;
        color: var(--muted);
        font-size: 0.88rem;
      }

      .meta a {
        color: inherit;
      }

      @media (max-width: 860px) {
        .shell {
          grid-template-columns: 1fr;
        }

        .hero,
        .panel {
          padding: 32px 24px;
        }
      }
    </style>
  </head>
  <body>
    <main class="shell">
      <section class="hero">
        <div class="eyebrow">Authenticated Port Gateway</div>
        <h1>Protected access to your local service.</h1>
        <p class="lead">
          Sign in with your username and password. The server will issue a secure session cookie and
          forward you to the mirrored upstream app after authentication.
        </p>
        <div class="points">
          <div class="point">
            <div class="point-mark"></div>
            <div>
              <strong>Password login</strong>
              <span>Users authenticate directly against the server on this port.</span>
            </div>
          </div>
          <div class="point">
            <div class="point-mark"></div>
            <div>
              <strong>Cookie session</strong>
              <span>A session cookie is created automatically after a successful login.</span>
            </div>
          </div>
          <div class="point">
            <div class="point-mark"></div>
            <div>
              <strong>Mirror redirect</strong>
              <span>Authenticated users are sent straight to the proxied application.</span>
            </div>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-card">
          <h2>Login</h2>
          <p>Enter your account credentials to open the mirrored site.</p>
          <div class="error" id="error-box">${escapedError}</div>
          <form id="login-form">
            <label>
              Username
              <input id="username" name="username" autocomplete="username" value="${escapedUsername}" required />
            </label>
            <label>
              Password
              <input id="password" name="password" type="password" autocomplete="current-password" required />
            </label>
            <button id="submit-button" type="submit">Open Mirror</button>
          </form>
          <div class="meta">
            <span>Target: /</span>
            <a href="/api/auth/me">Session status</a>
          </div>
        </div>
      </section>
    </main>
    <script>
      const form = document.getElementById("login-form");
      const submitButton = document.getElementById("submit-button");
      const errorBox = document.getElementById("error-box");

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        errorBox.style.display = "none";
        errorBox.textContent = "";
        submitButton.disabled = true;
        submitButton.textContent = "Signing in...";

        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;

        try {
          const response = await fetch("/api/auth/login", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
          });

          const data = await response.json().catch(() => ({}));

          if (!response.ok) {
            errorBox.textContent = data.message || "Login failed";
            errorBox.style.display = "block";
            return;
          }

          window.location.assign("/");
        } catch {
          errorBox.textContent = "Unable to reach the login service";
          errorBox.style.display = "block";
        } finally {
          submitButton.disabled = false;
          submitButton.textContent = "Open Mirror";
        }
      });
    </script>
  </body>
</html>`;
}

export function createApp({ upstreamOrigin = env.upstreamOrigin, withBootstrap = true } = {}) {
  const app = express();

  if (withBootstrap) {
    bootstrapAdmin();
  }

  app.use(
    helmet(
      isProd
        ? undefined
        : {
            contentSecurityPolicy: false,
            frameguard: false,
            crossOriginEmbedderPolicy: false
          }
    )
  );
  app.use(
    cors({
      origin: [/^http:\/\/localhost:\d+$/],
      credentials: true
    })
  );

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 120,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.json({ ok: true, upstreamOrigin });
  });

  app.get("/", (req, res, next) => {
    const user = getRequestUser(req);
    if (user) {
      return next();
    }

    return res.status(200).type("html").send(renderLoginPage());
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/admin", adminRoutes);

  const proxyRouter = createProxyRouter({ upstreamOrigin });
  app.use("/mirror", proxyRouter);
  app.use("/", proxyRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
