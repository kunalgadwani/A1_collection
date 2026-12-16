"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const categories = [
  { name: "Women", note: "Everyday elegance", image: "/images/women.png" },
  { name: "Men", note: "Made to stand out", image: "/images/men.png" },
  { name: "Ethnic", note: "Tradition, reimagined", image: "/images/ethnic.png" },
  { name: "Western", note: "Your modern edit", image: "/images/western.png" },
  { name: "Kids", note: "Little style stories", image: "/images/kids.png" },
  { name: "Accessories", note: "The finishing touch", image: "/images/accessories.png" },
];

const heroSlides = [
  { image: "/images/hero-model.png", alt: "A1 Collection featured fashion look" },
  { image: "/images/Hero_model2.jpg", alt: "A1 Collection featured fashion look 2" },
  { image: "/images/Hero-model3.jpg", alt: "A1 Collection featured fashion look 3" },
  { image: "/images/Hero-model4.jpg", alt: "A1 Collection featured fashion look 4" },
];

export default function Home() {
  const [activeHero, setActiveHero] = useState(0);
  const [incomingHero, setIncomingHero] = useState<number | null>(null);

  useEffect(() => {
    const slideshow = window.setInterval(() => {
      setActiveHero((current) => {
        const next = (current + 1) % heroSlides.length;
        setIncomingHero(next);
        return current;
      });
    }, 5000);

    return () => window.clearInterval(slideshow);
  }, []);

  return (
    <main className="storefront">
      <div className="announcement">
        <span>THE A1 EDIT</span>
        <p>Thoughtfully chosen styles. Made to be yours.</p>
        <span className="announcement-right">A LITTLE MORE YOU, EVERY DAY</span>
      </div>

      <header className="site-header">
        <a className="brand" href="/" aria-label="A1 Collection home">
          <Image src="/images/A1_logo.png" alt="A1 Collection" width={68} height={58} priority />
          <span className="brand-wordmark">A1<span>_</span>COLLECTION</span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <a href="#new-arrivals">NEW ARRIVALS</a>
          <a href="#categories">WOMEN</a>
          <a href="#categories">MEN</a>
          <a href="#categories">ETHNIC</a>
          <a href="#categories">ACCESSORIES</a>
        </nav>

        <div className="header-actions">
          <a href="/search" aria-label="Search" className="icon-link"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg></a>
          <a href="/account" aria-label="My account" className="icon-link"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21c.6-4.1 3.1-6.2 7.5-6.2s6.9 2.1 7.5 6.2"/></svg></a>
          <a href="/cart" aria-label="Shopping bag" className="icon-link bag-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg></a>
        </div>
      </header>

      <section className="hero" aria-label="A1 Collection featured collection">
        <Image
          className="hero-image hero-slide hero-slide-active"
          src={heroSlides[activeHero].image}
          alt={heroSlides[activeHero].alt}
          fill
          priority={activeHero === 0}
          sizes="100vw"
        />
        {incomingHero !== null && (
          <Image
            key={incomingHero}
            className="hero-image hero-incoming"
            src={heroSlides[incomingHero].image}
            alt={heroSlides[incomingHero].alt}
            fill
            sizes="100vw"
            onAnimationEnd={() => {
              setActiveHero(incomingHero);
              setIncomingHero(null);
            }}
          />
        )}
        <div className={`hero-next-preview ${incomingHero !== null ? "hero-preview-transitioning" : ""}`} aria-label="Next featured look">
          <Image src={heroSlides[incomingHero ?? ((activeHero + 1) % heroSlides.length)].image} alt="Next A1 Collection featured fashion look" fill sizes="280px" />
          <span className="hero-preview-count">{String((((incomingHero ?? activeHero) + 1) % heroSlides.length) + 1).padStart(2, "0")} / 04</span>
        </div>
        <div className="hero-shade" />
        <div className="hero-copy">
          <p className="eyebrow"><span /> THE NEW SEASON, YOUR WAY</p>
          <h1>Style that<br /><em>feels like you.</em></h1>
          <p className="hero-description">Discover thoughtfully selected clothing and accessories that bring together timeless craft and a fresh, modern point of view.</p>
          <div className="hero-buttons">
            <a className="button button-gold" href="#categories">EXPLORE COLLECTION <span>↗</span></a>
            <a className="text-button" href="#new-arrivals">DISCOVER THE EDIT <span>→</span></a>
          </div>
          <div className="hero-note"><span className="note-line" /> CURATED WITH CARE. WORN YOUR WAY.</div>
        </div>
        <div className="hero-index"><span>{String(activeHero + 1).padStart(2, "0")}</span> / {String(heroSlides.length).padStart(2, "0")}</div>
        <div className="hero-side-label">A1 COLLECTION — EST. WITH LOVE</div>
      </section>

      <section className="category-section" id="categories">
        <div className="section-heading">
          <div><p className="eyebrow dark-eyebrow">FIND YOUR A1 STYLE</p><h2>Explore the <em>collections.</em></h2></div>
          <a href="#new-arrivals" className="view-all">VIEW ALL COLLECTIONS <span>↗</span></a>
        </div>
        <div className="category-grid">
          {categories.map((category, index) => (
            <a className="category-card" href={`/collections/${category.name.toLowerCase()}`} key={category.name}>
              <div className="category-image-wrap">
                <Image src={category.image} alt={category.name} fill sizes="(max-width: 700px) 50vw, 33vw" />
                <span className="category-number">0{index + 1}</span>
                <span className="category-arrow">↗</span>
              </div>
              <div className="category-info"><div><h3>{category.name}</h3><p>{category.note}</p></div><span>EXPLORE</span></div>
            </a>
          ))}
        </div>
      </section>

      <section className="brand-note" id="new-arrivals">
        <span className="brand-note-mark">A1 / C</span>
        <p>Good style is personal. <em>Make it yours.</em></p>
        <a href="#categories">SHOP THE COLLECTION <span>↗</span></a>
      </section>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} A1_COLLECTION</span>
        <span>MADE FOR EVERY VERSION OF YOU.</span>
        <a href="/">BACK TO TOP ↑</a>
      </footer>
    </main>
  );
}
