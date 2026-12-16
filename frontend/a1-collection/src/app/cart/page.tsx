"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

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
  const [buyNowNotice, setBuyNowNotice] = useState(false);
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

  return (
    <main className="cart-page">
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
              <div><span>Delivery</span><span>Calculated at checkout</span></div>
              <div className="cart-total"><span>Total</span><strong>₹{subtotal.toLocaleString("en-IN")}</strong></div>
              <button type="button" className="cart-checkout-button" onClick={() => alert("Checkout and payment will be enabled once the store's checkout and payment gateway are connected.")}>PROCEED TO CHECKOUT ↗</button>
              <p className="cart-checkout-note">Checkout and payment are not active yet. Your items are saved in this browser.</p>
            </aside>
          </div>
        )}
        {buyNowNotice && items.length > 0 && <p className="cart-buy-note">Your selected item is ready in your bag.</p>}
      </section>
    </main>
  );
}
