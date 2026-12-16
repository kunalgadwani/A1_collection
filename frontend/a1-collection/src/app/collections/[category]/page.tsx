import Link from "next/link";

const categories = ["women", "men", "ethnic", "western", "kids", "accessories"];

type CategoryPageProps = {
  params: Promise<{ category: string }>;
};

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const categoryName = category.toLowerCase();
  const isKnownCategory = categories.includes(categoryName);

  if (!isKnownCategory) {
    return (
      <main className="category-empty-page">
        <Link className="category-page-brand" href="/">A1_COLLECTION</Link>
        <p className="category-not-found">Collection not found.</p>
      </main>
    );
  }

  return (
    <main className="category-empty-page">
      <header className="category-page-header">
        <Link className="category-page-brand" href="/">A1_COLLECTION</Link>
        <label className="category-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>
          <input
            type="search"
            placeholder={`Search in ${categoryName.charAt(0).toUpperCase() + categoryName.slice(1)}...`}
            aria-label={`Search in ${categoryName} collection`}
          />
        </label>
        <Link className="category-back-store" href="/">← BACK TO STORE</Link>
      </header>
      <div className="category-empty-space" aria-hidden="true" />
    </main>
  );
}
