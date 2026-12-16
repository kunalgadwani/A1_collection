"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const categories = ["women", "men", "ethnic", "western", "kids", "accessories"];

type Product = {
  productId: string;
  name: string;
  category: string;
  subcategory: string;
  sizes: string[];
  description: string;
  price: number;
  imageUrl: string;
};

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

function readCart(): CartItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem("a1_cart") || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function CategoryPage() {
  const params = useParams<{ category: string }>();
  const router = useRouter();
  const categoryName = params.category.toLowerCase();
  const isKnownCategory = categories.includes(categoryName);
  const title = categoryName.charAt(0).toUpperCase() + categoryName.slice(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>({});
  const [cartNotice, setCartNotice] = useState("");
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    setCartCount(readCart().reduce((sum, item) => sum + item.quantity, 0));
  }, []);

  useEffect(() => {
    if (!isKnownCategory) return;
    let cancelled = false;
    async function loadProducts() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`${API}/api/products?category=${encodeURIComponent(title)}`, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load this collection.");
        if (!cancelled) {
          const loaded: Product[] = data.products || [];
          setProducts(loaded);
          setSelectedSizes(Object.fromEntries(loaded.map(product => [product.productId, product.sizes[0] || ""])));
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load this collection.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadProducts();
    return () => { cancelled = true; };
  }, [categoryName, isKnownCategory, title]);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return products;
    return products.filter(product =>
      [product.name, product.subcategory, product.description, ...product.sizes]
        .some(value => value.toLowerCase().includes(query))
    );
  }, [products, search]);

  function addToCart(product: Product, buyNow = false) {
    const size = selectedSizes[product.productId];
    const quantity = Math.max(1, Math.min(99, Number(selectedQuantities[product.productId] || 1)));
    if (!size) {
      setCartNotice("Please select a size first.");
      return;
    }
    const cart = readCart();
    const existing = cart.find(item => item.productId === product.productId && item.size === size);
    if (existing) existing.quantity += quantity;
    else cart.push({
      productId: product.productId,
      name: product.name,
      category: product.category,
      subcategory: product.subcategory,
      size,
      price: Number(product.price),
      imageUrl: product.imageUrl,
      quantity,
    });
    localStorage.setItem("a1_cart", JSON.stringify(cart));
    setCartCount(cart.reduce((sum, item) => sum + item.quantity, 0));
    setCartNotice(`${product.name} added to your cart.`);
    if (buyNow) router.push("/cart?buynow=1");
  }

  if (!isKnownCategory) {
    return <main className="category-empty-page"><Link className="category-page-brand" href="/">A1_COLLECTION</Link><p className="category-not-found">Collection not found.</p></main>;
  }

  return (
    <main className="category-empty-page">
      <header className="category-page-header">
        <Link className="category-page-brand" href="/">A1_COLLECTION</Link>
        <label className="category-search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
          <input type="search" placeholder={`Search in ${title}...`} aria-label={`Search in ${title} collection`} value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <Link className="category-cart-link" href="/cart">CART ({cartCount})</Link>
        <Link className="category-back-store" href="/">← BACK TO STORE</Link>
      </header>

      <section className="category-catalogue">
        <div className="category-catalogue-heading">
          <p className="category-catalogue-kicker">A1_COLLECTION / THE EDIT</p>
          <h1>{title} <em>Collection</em></h1>
          <p>Discover pieces selected for your style.</p>
        </div>

        {cartNotice && <p className="store-cart-notice" role="status">{cartNotice}</p>}
        {loading ? <p className="category-catalogue-state">Loading the collection...</p>
          : error ? <p className="category-catalogue-state category-catalogue-error">{error}</p>
          : visibleProducts.length === 0 ? (
            <div className="category-catalogue-state category-no-products">
              <span>✳</span>
              <h2>{search ? "No matching pieces found." : "A new collection is on its way."}</h2>
              <p>{search ? "Try another product name or subcategory." : "New arrivals will appear here as soon as they are published."}</p>
            </div>
          ) : (
            <>
              <p className="category-product-count">{visibleProducts.length} {visibleProducts.length === 1 ? "PIECE" : "PIECES"}</p>
              <div className="store-product-grid">
                {visibleProducts.map(product => (
                  <article className="store-product-card" key={product.productId}>
                    <div className="store-product-image"><img src={product.imageUrl} alt={product.name} loading="lazy" /></div>
                    <div className="store-product-info">
                      <p className="store-product-subcategory">{product.subcategory}</p>
                      <h2>{product.name}</h2>
                      <p className="store-product-price">₹{Number(product.price).toLocaleString("en-IN")}</p>
                      <p className="store-product-sizes">SIZES: {product.sizes.join(" · ")}</p>
                      <p className="store-product-description">{product.description}</p>
                      <label className="store-size-select">SELECT SIZE
                        <select value={selectedSizes[product.productId] || ""} onChange={event => setSelectedSizes(current => ({ ...current, [product.productId]: event.target.value }))}>
                          {product.sizes.map(size => <option key={size} value={size}>{size}</option>)}
                        </select>
                      </label>
                      <div className="store-quantity-picker" aria-label={`Quantity for ${product.name}`}>
                        <span>QUANTITY</span>
                        <div>
                          <button type="button" aria-label="Decrease quantity" onClick={() => setSelectedQuantities(current => ({ ...current, [product.productId]: Math.max(1, (current[product.productId] || 1) - 1) }))}>−</button>
                          <input aria-label={`Quantity for ${product.name}`} type="number" min="1" max="99" value={selectedQuantities[product.productId] || 1} onChange={event => setSelectedQuantities(current => ({ ...current, [product.productId]: Math.max(1, Math.min(99, Number(event.target.value) || 1)) }))} />
                          <button type="button" aria-label="Increase quantity" onClick={() => setSelectedQuantities(current => ({ ...current, [product.productId]: Math.min(99, (current[product.productId] || 1) + 1) }))}>+</button>
                        </div>
                      </div>
                      <div className="store-product-actions">
                        <button type="button" className="store-add-cart" onClick={() => addToCart(product)}>ADD TO CART</button>
                        <button type="button" className="store-buy-now" onClick={() => addToCart(product, true)}>BUY NOW ↗</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
      </section>
    </main>
  );
}
