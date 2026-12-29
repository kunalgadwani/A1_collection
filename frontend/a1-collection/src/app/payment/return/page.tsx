"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Result = {
  paymentStatus: "PENDING" | "PAID" | "FAILED";
  orderId: string;
  amount: number;
  currency: string;
};

export default function PaymentReturnPage() {
  const [orderId, setOrderId] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const requestedOrderId = new URLSearchParams(window.location.search).get("order_id") || "";
    setOrderId(requestedOrderId);
    async function verifyPayment() {
      if (!requestedOrderId) {
        setError("The payment reference is missing.");
        setLoading(false);
        return;
      }
      const token = localStorage.getItem("a1_token");
      if (!token) {
        setError("Please log in to view your order payment status.");
        setLoading(false);
        return;
      }
      try {
        const response = await fetch(`${API}/api/payments/verify/${encodeURIComponent(requestedOrderId)}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "We could not verify your payment.");
        if (!active) return;
        setResult(data);
        if (data.paymentStatus === "PAID") localStorage.removeItem("a1_cart");
      } catch (verificationError) {
        if (active) setError(verificationError instanceof Error ? verificationError.message : "We could not verify your payment.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void verifyPayment();
    return () => { active = false; };
  }, []);

  const paid = result?.paymentStatus === "PAID";
  const pending = result?.paymentStatus === "PENDING";

  return (
    <main className="auth-page">
      <Link href="/" className="auth-brand">A1<span>_</span>COLLECTION</Link>
      <section className="auth-panel">
        <p className="auth-eyebrow">A1 COLLECTION / ORDER UPDATE</p>
        <h1>{loading ? "Checking your payment." : paid ? <>Payment <em>received.</em></> : pending ? <>Payment <em>pending.</em></> : <>Payment <em>not completed.</em></>}</h1>
        <p className="auth-intro">
          {loading ? "Please wait while we confirm the payment status with Cashfree." :
            paid ? "Thank you. Your payment has been verified successfully." :
            pending ? "Cashfree has not confirmed this payment yet. Please check again shortly." :
            error || "We could not confirm a successful payment for this order."}
        </p>
        {result && (
          <div className="profile-heading">
            <div>
              <p className="profile-kicker">ORDER REFERENCE</p>
              <h2>{result.orderId}</h2>
              <p className="profile-kicker">AMOUNT: ₹{Number(result.amount).toLocaleString("en-IN")}</p>
              <p className="profile-kicker">STATUS: {result.paymentStatus}</p>
            </div>
          </div>
        )}
        {error && !loading && <p className="auth-error" role="alert">{error}</p>}
        <Link href="/" className="auth-primary">CONTINUE SHOPPING <span>↗</span></Link>
        {!paid && !loading && <p className="auth-switch">If money was deducted, please don't pay again until your bank and Cashfree status are clear.</p>}
      </section>
      <Link href="/cart" className="auth-back">← RETURN TO YOUR BAG</Link>
    </main>
  );
}
