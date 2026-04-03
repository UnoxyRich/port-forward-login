import { Router } from "express";
import { hashPassword } from "../auth/password.js";
import { createUser, listUsers, setUserStatus } from "../db/database.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireAdmin);

router.get("/users", (req, res) => {
  return res.json({ users: listUsers() });
});

router.post("/users", (req, res) => {
  const { username, password, role = "user" } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "username and password are required" });
  }
  if (!["user", "admin"].includes(role)) {
    return res.status(400).json({ message: "role must be user or admin" });
  }

  try {
    const user = createUser({
      username,
      passwordHash: hashPassword(password),
      role
    });

    return res.status(201).json({ user });
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) {
      return res.status(409).json({ message: "username already exists" });
    }
    throw error;
  }
});

router.patch("/users/:id/status", (req, res) => {
  const { isActive } = req.body;
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be boolean" });
  }

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ message: "invalid user id" });
  }

  const user = setUserStatus(id, isActive);
  if (!user) {
    return res.status(404).json({ message: "user not found" });
  }

  return res.json({ user });
});

export default router;
