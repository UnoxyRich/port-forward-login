"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function onSubmit(event) {
    event.preventDefault();
    setError("");

    const response = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(data.message || "Login failed");
      return;
    }

    if (data.user?.role !== "admin") {
      setError("This account is not an admin");
      return;
    }

    router.push("/admin/users");
  }

  return (
    <main>
      <div className="card">
        <h1>Admin Login</h1>
        <form onSubmit={onSubmit}>
          <div className="row">
            <input
              placeholder="Admin username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="submit">Log In</button>
          </div>
        </form>
        {error ? <p className="error">{error}</p> : null}
      </div>
    </main>
  );
}
