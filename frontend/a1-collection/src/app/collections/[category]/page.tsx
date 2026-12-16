"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const categories = ["women", "men", "ethnic", "western", "kids", "accessories"];

type Product = {
  _id: string;
  productId: string;
  name: string;
  category: string;
  subcategory: string;
  sizes: string[];
  description: string;
  price: number;
  imageUrl: string;
};

export default function CategoryPage() {
  const params = useParams<{ category: string }>();
  const categoryName = params.category.toLowerCase();
  const isKnownCategory = categories.includes(categoryName);
  const title = categoryName.charAt(0).toUpperCase() + categoryName.slice(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
        if (!cancelled) setProducts(data.products || []);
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
        <Link className="category-back-store" href="/">← BACK TO STORE</Link>
      </header>

      <section className="category-catalogue">
        <div className="category-catalogue-heading">
          <p className="category-catalogue-kicker">A1_COLLECTION / THE EDIT</p>
          <h1>{title} <em>Collection</em></h1>
          <p>Discover pieces selected for your style.</p>
        </div>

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
                  <article className="store-product-card" key={product._id}>
                    <div className="store-product-image"><img src={product.imageUrl} alt={product.name} loading="lazy" /></div>
                    <div className="store-product-info">
                      <p className="store-product-subcategory">{product.subcategory}</p>
                      <h2>{product.name}</h2>
                      <p className="store-product-price">₹{Number(product.price).toLocaleString("en-IN")}</p>
                      <p className="store-product-sizes">SIZES: {product.sizes.join(" · ")}</p>
                      <p className="store-product-description">{product.description}</p>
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
