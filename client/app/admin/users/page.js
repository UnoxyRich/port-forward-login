"use client";

import { useEffect, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadUsers() {
    const response = await fetch(`${API_BASE}/api/admin/users`, {
      credentials: "include"
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(data.message || "Failed to load users");
      return;
    }

    setUsers(data.users || []);
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function onCreate(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const response = await fetch(`${API_BASE}/api/admin/users`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, role })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(data.message || "Failed to create user");
      return;
    }

    setUsername("");
    setPassword("");
    setRole("user");
    setMessage(`Created user ${data.user.username}`);
    loadUsers();
  }

  async function onToggleUser(user) {
    setError("");
    const response = await fetch(`${API_BASE}/api/admin/users/${user.id}/status`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !user.isActive })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(data.message || "Failed to update user");
      return;
    }

    setMessage(`Updated ${data.user.username}`);
    loadUsers();
  }

  return (
    <main>
      <div className="card">
        <h1>Admin - User Management</h1>
        <p>Create and manage user accounts for mirror access.</p>
      </div>

      <div className="card">
        <h2>Create User</h2>
        <form onSubmit={onCreate}>
          <div className="row">
            <input
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit">Create</button>
          </div>
        </form>
        {error ? <p className="error">{error}</p> : null}
        {message ? <p className="success">{message}</p> : null}
      </div>

      <div className="card">
        <h2>Users</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Username</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.username}</td>
                <td>{user.role}</td>
                <td>{user.isActive ? "Active" : "Disabled"}</td>
                <td>
                  <button className="secondary" onClick={() => onToggleUser(user)}>
                    {user.isActive ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
