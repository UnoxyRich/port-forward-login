import { Router } from "express";
import { findUserByUsername } from "../db/database.js";
import { verifyPassword } from "../auth/password.js";
import { clearSessionCookie, setSessionCookie, signSession } from "../auth/session.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "username and password are required" });
  }

  const user = findUserByUsername(username);
  if (!user || !user.isActive || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = signSession({ id: user.id, username: user.username, role: user.role });
  setSessionCookie(res, token);

  return res.json({
    user: {
      id: user.id,
      username: user.username,
      role: user.role
    }
  });
});

router.post("/logout", (req, res) => {
  clearSessionCookie(res);
  return res.status(204).send();
});

router.get("/me", requireAuth, (req, res) => {
  return res.json({
    user: {
      id: req.user.sub,
      username: req.user.username,
      role: req.user.role
    }
  });
});

export default router;
