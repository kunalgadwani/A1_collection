"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminPage() {
  const router=useRouter();
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    try {
      const user=JSON.parse(localStorage.getItem("a1_user")||"null");
      const token=localStorage.getItem("a1_token");
      if(!token||user?.role!=="admin"){router.replace("/admin-login");return;}
      setReady(true);
    } catch { router.replace("/admin-login"); }
  },[router]);
  function logout(){localStorage.removeItem("a1_token");localStorage.removeItem("a1_user");router.replace("/admin-login");}
  if(!ready)return <main className="auth-page"><p className="auth-intro">Verifying administrator session...</p></main>;
  return <main className="auth-page"><Link href="/" className="auth-brand">A1<span>_</span>COLLECTION</Link><section className="auth-panel"><p className="auth-eyebrow">OWNER ACCESS</p><h1>Store <em>dashboard.</em></h1><p className="auth-intro">You are signed in as the store administrator. The management tools will appear here as the store operations are built.</p><button className="auth-primary" onClick={logout}>LOG OUT <span>↗</span></button></section><Link href="/" className="auth-back">← BACK TO STORE</Link></main>;
}
