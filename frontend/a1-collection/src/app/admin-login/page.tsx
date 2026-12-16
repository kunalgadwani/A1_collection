"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function AdminLoginPage() {
  const router=useRouter(); const [adminId,setAdminId]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const [loading,setLoading]=useState(false); const [showPassword,setShowPassword]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setLoading(true);
    try {
      const response=await fetch(`${API}/api/auth/admin/login`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({adminId,password})});
      const data=await response.json();if(!response.ok)throw new Error(data.message||"Login failed.");
      localStorage.setItem("a1_token",data.token);localStorage.setItem("a1_user",JSON.stringify(data.user));router.push("/admin");
    } catch(err) {setError(err instanceof Error?err.message:"Something went wrong.");}
    finally {setLoading(false);}
  }
  return (
    <main className="auth-page">
      <Link href="/" className="auth-brand">A1<span>_</span>COLLECTION</Link>
      <section className="auth-panel">
        <p className="auth-eyebrow">RESTRICTED STORE ACCESS</p><h1>Admin <em>login.</em></h1>
        <p className="auth-intro">Sign in with the administrator credentials configured by the store owner.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Admin ID<input required autoComplete="username" value={adminId} onChange={e=>setAdminId(e.target.value)} placeholder="Administrator ID" /></label>
          <label>Password<div className="password-input-wrap"><input type={showPassword?"text":"password"} required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Administrator password" /><button type="button" className="password-toggle" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?"Hide password":"Show password"} aria-pressed={showPassword}>{showPassword?"HIDE":"SHOW"}</button></div></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-primary" disabled={loading}>{loading?"VERIFYING...":"SECURE ADMIN LOGIN"} <span>↗</span></button>
        </form>
        <p className="auth-security">Admin registration is disabled. Credentials are controlled by the store owner.</p>
      </section>
      <Link href="/login" className="auth-back">← CUSTOMER LOGIN</Link>
    </main>
  );
}
