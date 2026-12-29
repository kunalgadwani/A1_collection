"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function LoginPage() {
  const router = useRouter();
  const [mobileNumber, setMobileNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${API}/api/auth/user/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobileNumber, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Login failed.");
      localStorage.setItem("a1_token", data.token);
      localStorage.setItem("a1_user", JSON.stringify(data.user));
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && next.startsWith("/") ? next : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <Link href="/" className="auth-brand">A1<span>_</span>COLLECTION</Link>
      <section className="auth-panel">
        <p className="auth-eyebrow">CUSTOMER ACCOUNT</p>
        <h1>Welcome <em>back.</em></h1>
        <p className="auth-intro">Log in to continue your A1 experience.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Mobile number<input type="tel" autoComplete="tel" inputMode="tel" required value={mobileNumber} onChange={e => setMobileNumber(e.target.value)} placeholder="Your mobile number" /></label>
          <label>Password<div className="password-input-wrap"><input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? "HIDE" : "SHOW"}</button></div></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-primary" disabled={loading}>{loading ? "PLEASE WAIT..." : "LOG IN"} <span>↗</span></button>
        </form>
        <p className="auth-switch">New to A1? <Link href="/signup">Create an account</Link></p>
        <div className="auth-divider"><span>STORE ACCESS</span></div>
        <Link href="/admin-login" className="admin-entry">ADMINISTRATOR LOGIN <span>↗</span></Link>
      </section>
      <Link href="/" className="auth-back">← BACK TO STORE</Link>
    </main>
  );
}
