import { View } from "./View.js";
import { icon } from "../icons.js";
import { disposeShopMaps, renderShopMap } from "../map.js";
import { mapShowcase, shopCard } from "./partials.js";

export class HomeView extends View {
  render(state) {
    disposeShopMaps(this.root);
    const shops = state.shops || [];
    const preview = shops.slice(0, 4);
    const directoryContent = preview.length
      ? `<div class="shop-grid">${preview.map(shopCard).join("")}</div>`
      : state.shopsLoaded
        ? '<div class="empty card">No approved shops are listed yet. Check back soon or invite a local business to join.</div>'
        : '<div class="empty card">Loading approved shops...</div>';

    super.render(`
      <main class="home-page">
      <section class="hero" id="home">
        <div class="container hero-layout">
          <div class="hero-copy">
            <span class="hero-kicker">${icon("pin", 14)} Mati City · Davao Oriental</span>
            <h1>Mati Groom <span class="hero-amp">&amp;</span> Glow</h1>
            <p class="hero-sub">Barbershop and Salon Locator</p>
            <p class="hero-tag">Find. Book. <em>Look Your Best.</em></p>
            <form class="hero-search" id="home-search" role="search">
              <label class="sr-only" for="home-search-input">Search barbershops, salons, or services</label>
              ${icon("search", 20)}
              <input id="home-search-input" name="search" type="search" placeholder="Search barbershops, salons, or services...">
              <button class="hero-search-btn" type="submit" aria-label="Search shops">${icon("search", 20)}</button>
            </form>
            <div class="hero-features">
              <div class="hero-feature"><span class="hero-feature-icon">${icon("pin", 18)}</span><div><strong>Find Nearby Shops</strong><small>Browse trusted local spots in Mati City.</small></div></div>
              <div class="hero-feature"><span class="hero-feature-icon">${icon("shield", 18)}</span><div><strong>Trusted &amp; Verified</strong><small>Every listing is reviewed before going live.</small></div></div>
              <div class="hero-feature"><span class="hero-feature-icon">${icon("star", 18)}</span><div><strong>Top Rated Services</strong><small>Compare services and read real reviews.</small></div></div>
            </div>
          </div>
        </div>
      </section>

      <section class="section directory-section" id="directory">
        <div class="container">
          <div class="section-title">
            <span class="eyebrow">Mati City Directory</span>
            <h2>Available Shops in Mati City</h2>
            <p>Discover the best barbershops and salons near you.</p>
          </div>
          <div class="category-pills">
            <a class="category-pill is-active" href="shops.html">${icon("grid", 15)} All</a>
            <a class="category-pill" href="shops.html?category=Barbershop">${icon("scissors", 15)} Barbershops</a>
            <a class="category-pill" href="shops.html?category=Salon">${icon("flower", 15)} Salons</a>
          </div>
          ${directoryContent}
          <div class="section-more"><a class="btn btn-primary" href="shops.html">View all shops ${icon("arrow", 16)}</a></div>
        </div>
      </section>

      <section class="section map-section" id="map">
        <div class="container">
          ${mapShowcase({ shops, mapId: "home-map", title: "Shop Locations in Mati City", allHref: "shops.html", ctaLabel: "Open full directory" })}
        </div>
      </section>

      <section class="section about-section" id="about">
        <div class="container about-layout">
          <div class="about-copy">
            <span class="eyebrow">About Mati Groom &amp; Glow</span>
            <h2>Your local guide to looking and feeling your best.</h2>
            <p>Mati Groom &amp; Glow brings approved barbershops and salons in Mati City into one simple directory. Check services and prices, see which chairs are free, read customer reviews, and get directions before you leave home.</p>
            <p>Every business is reviewed by an administrator before it appears, so you can explore with confidence. Shop owners can list their business, manage services, and respond to home-service requests from their own dashboard.</p>
            <ul class="about-points">
              <li>${icon("check", 16)} Search and filter verified shops</li>
              <li>${icon("check", 16)} Interactive map centered on Mati City</li>
              <li>${icon("check", 16)} Detailed services, reviews, and prices</li>
              <li>${icon("check", 16)} Bookmarks and home-service requests</li>
            </ul>
            <div class="about-actions">
              <a class="btn btn-primary" href="register.html?role=owner">${icon("store", 17)} List your business</a>
              <a class="btn btn-outline" href="shops.html">Explore the directory</a>
            </div>
          </div>
        </div>
      </section>

      <section class="section contact-section" id="contact">
        <div class="container">
          <div class="section-title">
            <span class="eyebrow">Contact &amp; Support</span>
            <h2>We’re here to help you find your glow.</h2>
            <p>Questions about a listing, your account, or joining the directory? Start with the right desk below.</p>
          </div>
          <div class="contact-grid">
            <article class="contact-card">
              <span class="contact-icon">${icon("pin", 22)}</span>
              <h3>Visit Mati City</h3>
              <p>Davao Oriental, Philippines. Our listings cover barbershops and salons around Mati City and nearby barangays.</p>
            </article>
            <article class="contact-card">
              <span class="contact-icon">${icon("user", 22)}</span>
              <h3>Customers</h3>
              <p>Sign in to save bookmarks, track home-service requests, and write reviews for shops you’ve visited.</p>
              <a class="text-link" href="login.html">Go to sign in ${icon("arrow", 14)}</a>
            </article>
            <article class="contact-card">
              <span class="contact-icon">${icon("store", 22)}</span>
              <h3>Shop Owners</h3>
              <p>Create an owner account to submit your business, add services, and update your chair availability.</p>
              <a class="text-link" href="register.html?role=owner">Register your shop ${icon("arrow", 14)}</a>
            </article>
          </div>
        </div>
      </section>
      </main>
    `);

    renderShopMap(this.root.querySelector("#home-map"), shops);
  }
}
