import jwt from "jsonwebtoken";
import { env, isProd } from "../config/env.js";

export function signSession(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role
    },
    env.cookieSecret,
    { expiresIn: env.sessionTtl }
  );
}

export function verifySession(token) {
  return jwt.verify(token, env.cookieSecret);
}

export function setSessionCookie(res, token) {
  res.cookie("session", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/"
  });
}

export function clearSessionCookie(res) {
  res.clearCookie("session", {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/"
  });
}
