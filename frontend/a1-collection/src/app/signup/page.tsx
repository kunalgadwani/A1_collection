"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${API}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, mobileNumber, address, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Signup failed.");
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
        <p className="auth-eyebrow">BECOME PART OF A1</p>
        <h1>Create your <em>account.</em></h1>
        <p className="auth-intro">A more personal way to discover your style.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Full name<input required autoComplete="name" maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="Your name" /></label>
          <label>Mobile number<input type="tel" required autoComplete="tel" inputMode="tel" value={mobileNumber} onChange={e => setMobileNumber(e.target.value)} placeholder="Your mobile number" /></label>
          <label>Address<input required autoComplete="street-address" maxLength={500} value={address} onChange={e => setAddress(e.target.value)} placeholder="Home or work address" /></label>
          <label>Password<div className="password-input-wrap"><input type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? "HIDE" : "SHOW"}</button></div></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-primary" disabled={loading}>{loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"} <span>↗</span></button>
        </form>
        <p className="auth-switch">Already have an account? <Link href="/login">Log in</Link></p>
      </section>
      <Link href="/" className="auth-back">← BACK TO STORE</Link>
    </main>
  );
}
