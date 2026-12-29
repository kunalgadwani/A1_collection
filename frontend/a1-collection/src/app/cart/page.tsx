"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

declare global {
  interface Window {
    Cashfree?: (options: { mode: "sandbox" | "production" }) => {
      checkout: (options: { paymentSessionId: string; redirectTarget?: string }) => Promise<{ error?: { message?: string } } | void>;
    };
  }
}

type CartItem = {
  productId: string;
  name: string;
  category: string;
  subcategory: string;
  size: string;
  price: number;
  imageUrl: string;
  quantity: number;
};

export default function CartPage() {
  const router = useRouter();
  const [buyNowNotice, setBuyNowNotice] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [cashfreeReady, setCashfreeReady] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("a1_cart") || "[]");
      setItems(Array.isArray(stored) ? stored : []);
    } catch {
      setItems([]);
    }
    setBuyNowNotice(new URLSearchParams(window.location.search).get("buynow") === "1");
    setReady(true);
  }, []);

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);

  function save(next: CartItem[]) {
    setItems(next);
    localStorage.setItem("a1_cart", JSON.stringify(next));
  }

  function changeQuantity(productId: string, size: string, delta: number) {
    save(items.map(item => item.productId === productId && item.size === size
      ? { ...item, quantity: Math.max(1, item.quantity + delta) }
      : item));
  }

  function removeItem(productId: string, size: string) {
    save(items.filter(item => !(item.productId === productId && item.size === size)));
  }

  async function startCheckout() {
    setCheckoutError("");
    const token = localStorage.getItem("a1_token");
    if (!token) {
      router.push("/login?next=/cart");
      return;
    }
    if (!window.Cashfree) {
      setCheckoutError("Payment checkout is still loading. Please try again in a moment.");
      return;
    }
    setCheckoutLoading(true);
    try {
      const response = await fetch(`${API}/api/payments/create-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ items: items.map(item => ({ productId: item.productId, size: item.size, quantity: item.quantity })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to start checkout.");
      const cashfree = window.Cashfree({ mode: data.mode });
      const result = await cashfree.checkout({ paymentSessionId: data.paymentSessionId, redirectTarget: "_self" });
      if (result && result.error) throw new Error(result.error.message || "Cashfree could not open checkout.");
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Unable to start checkout.");
      setCheckoutLoading(false);
    }
  }

  return (
    <main className="cart-page">
      <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="afterInteractive" onLoad={() => setCashfreeReady(true)} />
      <header className="cart-header">
        <Link href="/" className="cart-brand">A1<span>_</span>COLLECTION</Link>
        <Link href="/" className="cart-continue">← CONTINUE SHOPPING</Link>
      </header>
      <section className="cart-content">
        <p className="cart-kicker">YOUR SELECTION</p>
        <h1>Shopping <em>bag.</em></h1>
        <p className="cart-intro">Review your selected pieces before proceeding.</p>
        {!ready ? <p className="cart-empty">Loading your bag...</p> : items.length === 0 ? (
          <div className="cart-empty">
            <span>✳</span>
            <h2>Your bag is waiting.</h2>
            <p>Explore the collection and add something you love.</p>
            <Link href="/" className="cart-shop-button">EXPLORE THE STORE ↗</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {items.map(item => (
                <article className="cart-item" key={item.productId + item.size}>
                  <img src={item.imageUrl} alt={item.name} />
                  <div className="cart-item-details">
                    <p className="cart-item-category">{item.category} / {item.subcategory}</p>
                    <h2>{item.name}</h2>
                    <p className="cart-item-meta">PRODUCT ID: {item.productId}</p>
                    <p className="cart-item-meta">SIZE: {item.size}</p>
                    <p className="cart-item-price">₹{item.price.toLocaleString("en-IN")}</p>
                    <div className="cart-item-controls">
                      <div className="cart-quantity">
                        <button type="button" aria-label="Decrease quantity" onClick={() => changeQuantity(item.productId, item.size, -1)}>−</button>
                        <span>{item.quantity}</span>
                        <button type="button" aria-label="Increase quantity" onClick={() => changeQuantity(item.productId, item.size, 1)}>+</button>
                      </div>
                      <button type="button" className="cart-remove" onClick={() => removeItem(item.productId, item.size)}>REMOVE</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <aside className="cart-summary">
              <p className="cart-summary-kicker">ORDER SUMMARY</p>
              <div><span>Subtotal</span><strong>₹{subtotal.toLocaleString("en-IN")}</strong></div>
              <div><span>Delivery</span><span>Not included</span></div>
              <div className="cart-total"><span>Total</span><strong>₹{subtotal.toLocaleString("en-IN")}</strong></div>
              <button type="button" className="cart-checkout-button" onClick={startCheckout} disabled={checkoutLoading || !cashfreeReady}>{checkoutLoading ? "CONNECTING TO CASHFREE..." : !cashfreeReady ? "LOADING PAYMENT..." : "PROCEED TO CHECKOUT ↗"}</button>
              {checkoutError && <p className="auth-error" role="alert">{checkoutError}</p>}
              <p className="cart-checkout-note">Secure checkout powered by Cashfree. Delivery charges are not included in this total. Sign in is required to place an order.</p>
            </aside>
          </div>
        )}
        {buyNowNotice && items.length > 0 && <p className="cart-buy-note">Your selected item is ready in your bag.</p>}
      </section>
    </main>
  );
}
