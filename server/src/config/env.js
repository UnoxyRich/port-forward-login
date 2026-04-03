import dotenv from "dotenv";

dotenv.config({ path: process.cwd() + "/../.env" });

dotenv.config();

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function normalizeSessionTtl(rawValue) {
  if (!rawValue) {
    return "8h";
  }

  if (/^\d+$/.test(rawValue)) {
    return `${rawValue}h`;
  }

  return rawValue;
}

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || "development",
  cookieSecret: required("COOKIE_SECRET", "local-dev-change-me"),
  sessionTtl: normalizeSessionTtl(process.env.SESSION_TTL || "8h"),
  upstreamOrigin: required("UPSTREAM_ORIGIN", "http://127.0.0.1:8080"),
  adminBootstrapUser: required("ADMIN_BOOTSTRAP_USER", "admin"),
  adminBootstrapPass: required("ADMIN_BOOTSTRAP_PASS", "admin123456")
};

export const isProd = env.nodeEnv === "production";
