"use client";

import Link from "next/link";

export default function AccountPage() {
  return (
    <main className="auth-page">
      <Link href="/" className="auth-brand">A1<span>_</span>COLLECTION</Link>
      <section className="auth-panel account-panel">
        <p className="auth-eyebrow">WELCOME TO A1_COLLECTION</p>
        <h1>Your style.<br /><em>Your account.</em></h1>
        <p className="auth-intro">Sign in to your account or create one to make every visit yours.</p>
        <div className="auth-choice-list">
          <Link href="/login" className="auth-primary">LOG IN <span>↗</span></Link>
          <Link href="/signup" className="auth-secondary">CREATE AN ACCOUNT <span>↗</span></Link>
        </div>
        <div className="auth-divider"><span>STORE ACCESS</span></div>
        <Link href="/admin-login" className="admin-entry">ADMINISTRATOR LOGIN <span>↗</span></Link>
      </section>
      <Link href="/" className="auth-back">← BACK TO STORE</Link>
    </main>
  );
}
