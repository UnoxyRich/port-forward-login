"use client";

import { useMemo } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

export default function MirrorPage() {
  const mirrorUrl = useMemo(() => `${API_BASE}/mirror/`, []);

  return (
    <main>
      <div className="card">
        <h1>Mirrored Website</h1>
        <p>You must be logged in. This view loads the configured upstream through backend auth.</p>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <iframe
          title="Mirrored website"
          src={mirrorUrl}
          style={{ width: "100%", height: "70vh", border: "none" }}
        />
      </div>
    </main>
  );
}
