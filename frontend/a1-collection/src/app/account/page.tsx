"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type CustomerProfile = {
  id: string;
  userId: string;
  name: string;
  mobileNumber: string;
  address: string;
  role: "user";
};

export default function AccountPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [draft, setDraft] = useState({ name: "", mobileNumber: "", address: "" });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      const token = localStorage.getItem("a1_token");
      if (!token) {
        router.replace("/login");
        return;
      }
      try {
        const response = await fetch(API + "/api/auth/user/me", {
          headers: { Authorization: "Bearer " + token },
          cache: "no-store"
        });
        const data = await response.json();
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("a1_token");
            localStorage.removeItem("a1_user");
            router.replace("/login");
            return;
          }
          throw new Error(data.message || "Unable to load your account.");
        }
        if (!active) return;
        setProfile(data.user);
        setDraft({ name: data.user.name || "", mobileNumber: data.user.mobileNumber || "", address: data.user.address || "" });
        localStorage.setItem("a1_user", JSON.stringify(data.user));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Unable to load your account.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    return () => { active = false; };
  }, [router]);

  function startEditing() {
    if (!profile) return;
    setDraft({ name: profile.name, mobileNumber: profile.mobileNumber, address: profile.address });
    setError("");
    setNotice("");
    setEditing(true);
  }

  function cancelEditing() {
    if (profile) setDraft({ name: profile.name, mobileNumber: profile.mobileNumber, address: profile.address });
    setEditing(false);
    setError("");
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = localStorage.getItem("a1_token");
    if (!token) {
      router.replace("/login");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(API + "/api/auth/user/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token
        },
        body: JSON.stringify(draft)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save your details.");
      setProfile(data.user);
      setDraft({ name: data.user.name, mobileNumber: data.user.mobileNumber, address: data.user.address });
      localStorage.setItem("a1_user", JSON.stringify(data.user));
      setEditing(false);
      setNotice("Your account details have been saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save your details.");
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    localStorage.removeItem("a1_token");
    localStorage.removeItem("a1_user");
    router.replace("/login");
  }

  return (
    <main className="auth-page">
      <Link href="/" className="auth-brand">A1<span>_</span>COLLECTION</Link>
      <section className="auth-panel profile-panel">
        <p className="auth-eyebrow">YOUR A1 EXPERIENCE</p>
        <h1>My <em>account.</em></h1>
        <p className="auth-intro">View and manage the details saved to your customer account.</p>
        {loading ? (
          <p className="profile-status">LOADING YOUR ACCOUNT...</p>
        ) : profile ? (
          <>
            <div className="profile-heading">
              <div>
                <p className="profile-kicker">CUSTOMER PROFILE</p><p className="profile-kicker">USER ID: {profile.userId}</p>
                <h2>{profile.name}</h2>
              </div>
              {!editing && <button type="button" className="profile-edit-button" onClick={startEditing}>EDIT DETAILS</button>}
            </div>
            <form className="auth-form profile-form" onSubmit={saveProfile}>
              <label>Full name
                <input required maxLength={80} autoComplete="name" readOnly={!editing}
                  value={editing ? draft.name : profile.name}
                  onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} />
              </label>
              <label>Mobile number
                <input required type="tel" inputMode="tel" autoComplete="tel" readOnly={!editing}
                  value={editing ? draft.mobileNumber : profile.mobileNumber}
                  onChange={event => setDraft(current => ({ ...current, mobileNumber: event.target.value }))} />
              </label>
              <label>Address
                <input required maxLength={500} autoComplete="street-address" readOnly={!editing}
                  value={editing ? draft.address : profile.address}
                  onChange={event => setDraft(current => ({ ...current, address: event.target.value }))} />
              </label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              {notice && <p className="profile-success" role="status">{notice}</p>}
              {editing && (
                <div className="profile-actions">
                  <button className="auth-primary" type="submit" disabled={saving}>{saving ? "SAVING..." : "SAVE CHANGES"} <span>↗</span></button>
                  <button className="profile-cancel-button" type="button" onClick={cancelEditing} disabled={saving}>CANCEL</button>
                </div>
              )}
            </form>
            <div className="profile-footer">
              <span>Your password remains private and is never displayed here.</span>
              <button type="button" onClick={logout}>LOG OUT ↗</button>
            </div>
          </>
        ) : (
          <>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <Link href="/login" className="auth-primary">RETURN TO LOGIN <span>↗</span></Link>
          </>
        )}
      </section>
      <Link href="/" className="auth-back">← BACK TO STORE</Link>
    </main>
  );
}
