import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <div className="card">
        <h1>Port Forward Login</h1>
        <p>Mirror one local website port with authentication.</p>
        <div className="row">
          <Link href="/login">User Login</Link>
          <Link href="/admin/login">Admin Login</Link>
          <Link href="/mirror">Open Mirror</Link>
        </div>
      </div>
    </main>
  );
}
