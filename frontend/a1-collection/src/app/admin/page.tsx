"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const CATEGORIES = ["Women", "Men", "Ethnic", "Western", "Kids", "Accessories"];
const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "Free Size"];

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
  createdAt: string;
  expiryDays?: number;
  expiresAt?: string;
};
type ProductForm = {
  name: string;
  category: string;
  subcategory: string;
  sizes: string[];
  description: string;
  price: string;
  expiryDays: number;
  image: File | null;
};

const emptyForm: ProductForm = {
  name: "", category: "Women", subcategory: "", sizes: [], description: "", price: "", expiryDays: 3, image: null,
};

export default function AdminPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState("");
  const [customSize, setCustomSize] = useState("");

  const loadProducts = useCallback(async (authToken: string) => {
    setListLoading(true);
    try {
      const response = await fetch(`${API}/api/products/admin`, { headers: { Authorization: `Bearer ${authToken}` } });
      const data = await response.json();
      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("a1_token");
        localStorage.removeItem("a1_user");
        router.replace("/admin-login");
        return;
      }
      if (!response.ok) throw new Error(data.message || "Could not load products.");
      setProducts(data.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load products.");
    } finally {
      setListLoading(false);
    }
  }, [router]);

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("a1_user") || "null");
      const savedToken = localStorage.getItem("a1_token") || "";
      if (!savedToken || user?.role !== "admin") { router.replace("/admin-login"); return; }
      setToken(savedToken);
      setReady(true);
      void loadProducts(savedToken);
    } catch { router.replace("/admin-login"); }
  }, [router, loadProducts]);

  function logout() {
    localStorage.removeItem("a1_token");
    localStorage.removeItem("a1_user");
    router.replace("/admin-login");
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setPreview("");
    setCustomSize("");
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEdit(product: Product) {
    setEditingId(product._id);
    setForm({
      name: product.name,
      category: product.category,
      subcategory: product.subcategory,
      sizes: product.sizes,
      description: product.description,
      price: String(product.price),
      expiryDays: product.expiryDays || 3,
      image: null,
    });
    setPreview(product.imageUrl);
    setCustomSize("");
    setError("");
    setNotice("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateField<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setForm(current => ({ ...current, [key]: value }));
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Image must be smaller than 8 MB.");
      event.target.value = "";
      return;
    }
    setError("");
    setForm(current => ({ ...current, image: file }));
    setPreview(URL.createObjectURL(file));
  }

  function toggleSize(size: string) {
    setForm(current => ({
      ...current,
      sizes: current.sizes.includes(size) ? current.sizes.filter(item => item !== size) : [...current.sizes, size],
    }));
  }

  function addCustomSize() {
    const values = customSize.split(",").map(value => value.trim()).filter(Boolean);
    if (values.length) {
      setForm(current => ({ ...current, sizes: [...new Set([...current.sizes, ...values])] }));
      setCustomSize("");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!form.sizes.length) { setError("Select at least one size."); return; }
    if (!editingId && !form.image) { setError("Please upload a product image."); return; }
    setLoading(true);
    try {
      let image: { name: string; type: string; base64: string } | undefined;
      if (form.image) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Could not read the selected image."));
          reader.readAsDataURL(form.image as File);
        });
        image = {
          name: form.image.name,
          type: form.image.type,
          base64: dataUrl.split(",")[1],
        };
      }
      const payload = {
        name: form.name,
        category: form.category,
        subcategory: form.subcategory,
        sizes: form.sizes,
        description: form.description,
        price: form.price,
        expiryDays: form.expiryDays,
        ...(image ? { image } : {}),
      };
      const response = await fetch(editingId ? `${API}/api/products/${editingId}` : `${API}/api/products`, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save product.");
      setNotice(data.message || "Product saved.");
      setShowForm(false);
      setForm(emptyForm);
      setPreview("");
      setEditingId(null);
      await loadProducts(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete "${product.name}"? This will also remove its image from GitHub.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API}/api/products/${product._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not delete product.");
      setNotice(data.message || "Product deleted.");
      await loadProducts(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete product.");
    }
  }

  if (!ready) return <main className="admin-loading">Verifying administrator session...</main>;

  return (
    <main className="admin-dashboard">
      <header className="admin-topbar">
        <Link href="/" className="admin-brand">A1<span>_</span>COLLECTION</Link>
        <div className="admin-top-actions"><span>STORE ADMINISTRATION</span><button onClick={logout}>LOG OUT ↗</button></div>
      </header>

      <section className="admin-content">
        <div className="admin-welcome">
          <div><p className="admin-kicker">OWNER ACCESS / PRODUCT MANAGEMENT</p><h1>Store <em>dashboard.</em></h1><p>Manage your collection, product details and catalogue images.</p></div>
          <button className="admin-create-button" onClick={openCreate}>＋ CREATE PRODUCT</button>
        </div>

        {notice && <p className="admin-notice" role="status">{notice}</p>}
        {error && !showForm && <p className="admin-error" role="alert">{error}</p>}

        {showForm && (
          <section className="admin-editor">
            <div className="admin-editor-heading"><div><p className="admin-kicker">{editingId ? "UPDATE LISTING" : "NEW LISTING"}</p><h2>{editingId ? "Edit product" : "Create product"}</h2></div><button type="button" className="admin-close" onClick={() => { setShowForm(false); setError(""); }}>CLOSE ×</button></div>
            <form onSubmit={submit} className="admin-product-form">
              <div className="admin-image-field">
                <div className="admin-image-preview">{preview ? <img src={preview} alt="Product preview" /> : <div><span>＋</span><small>PRODUCT IMAGE</small></div>}</div>
                <label className="admin-upload-button">UPLOAD IMAGE<input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} /></label>
                <small className="admin-field-hint">JPG, PNG or WebP · max 8 MB · stored in GitHub</small>
                {editingId && <small className="admin-field-hint">Leave empty to keep the current image.</small>}
              </div>
              <div className="admin-form-fields">
                <label>PRODUCT NAME<input required maxLength={120} value={form.name} onChange={e => updateField("name", e.target.value)} placeholder="e.g. Handwoven cotton kurti" /></label>
                <div className="admin-form-row">
                  <label>CATEGORY<select value={form.category} onChange={e => updateField("category", e.target.value)}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label>
                  <label>PRODUCT CATEGORY / SUBCATEGORY<input required maxLength={80} value={form.subcategory} onChange={e => updateField("subcategory", e.target.value)} placeholder="e.g. Kurtis, Sarees, Shirts" /></label>
                </div>
                <fieldset className="admin-size-field"><legend>AVAILABLE SIZES</legend><div className="admin-size-options">{SIZE_OPTIONS.map(size => <label key={size} className={form.sizes.includes(size) ? "selected" : ""}><input type="checkbox" checked={form.sizes.includes(size)} onChange={() => toggleSize(size)} />{size}</label>)}</div><div className="admin-custom-size"><input value={customSize} onChange={e => setCustomSize(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCustomSize(); } }} placeholder="Add custom sizes (e.g. 2-3Y, 28, 30)" /><button type="button" onClick={addCustomSize}>ADD SIZE</button></div>{form.sizes.filter(size => !SIZE_OPTIONS.includes(size)).length > 0 && <p className="admin-custom-size-list">Added: {form.sizes.filter(size => !SIZE_OPTIONS.includes(size)).join(", ")}</p>}</fieldset>
                <label>DESCRIPTION<textarea required maxLength={3000} rows={4} value={form.description} onChange={e => updateField("description", e.target.value)} placeholder="Describe the fabric, fit, finish and other product details..." /></label>
                <label>PRICE (₹)<input required type="number" min="0" step="0.01" value={form.price} onChange={e => updateField("price", e.target.value)} placeholder="e.g. 1499" /></label>
                <label>AUTO-DELETE AFTER
                  <select value={form.expiryDays} onChange={e => updateField("expiryDays", Number(e.target.value))}>
                    <option value={3}>3 days (default)</option>
                    <option value={4}>4 days</option>
                    <option value={5}>5 days</option>
                  </select>
                  <small className="admin-field-hint">The product and its GitHub image will be automatically deleted after this period. Editing the listing restarts its selected expiry period.</small>
                </label>
                {error && <p className="admin-error" role="alert">{error}</p>}
                <div className="admin-form-actions"><button className="admin-save-button" disabled={loading}>{loading ? "SAVING..." : editingId ? "SAVE CHANGES ↗" : "PUBLISH PRODUCT ↗"}</button><button type="button" className="admin-cancel-button" onClick={() => { setShowForm(false); setError(""); }}>CANCEL</button></div>
              </div>
            </form>
          </section>
        )}

        <div className="admin-list-heading"><div><p className="admin-kicker">YOUR INVENTORY</p><h2>All products <span>{products.length}</span></h2></div></div>
        {listLoading ? <p className="admin-empty">Loading your products...</p> : products.length === 0 ? <div className="admin-empty"><span>✳</span><h3>Your collection starts here.</h3><p>No products have been published yet.</p><button onClick={openCreate}>CREATE YOUR FIRST PRODUCT ↗</button></div> : (
          <div className="admin-product-grid">
            {products.map(product => <article className="admin-product-card" key={product._id}>
              <div className="admin-product-image"><img src={product.imageUrl} alt={product.name} /></div>
              <div className="admin-product-details"><p className="admin-product-category">{product.category} / {product.subcategory}</p><p className="admin-product-sizes">Product ID: {product.productId}</p><h3>{product.name}</h3><p className="admin-product-price">₹{Number(product.price).toLocaleString("en-IN")}</p><p className="admin-product-sizes">Sizes: {product.sizes.join(", ")}</p><p className="admin-product-sizes">Auto-delete: {product.expiryDays || 3} days · Expires {product.expiresAt ? new Date(product.expiresAt).toLocaleString("en-IN") : "in 3 days"}</p><p className="admin-product-description">{product.description}</p><div className="admin-product-actions"><button onClick={() => openEdit(product)}>EDIT / UPDATE</button><button onClick={() => void deleteProduct(product)}>DELETE</button></div></div>
            </article>)}
          </div>
        )}
      </section>
    </main>
  );
}
