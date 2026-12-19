import { icon, starsMarkup } from "../icons.js";
import { escapeHtml, formatDate, initials, priceRange } from "../logic.js";

export const SHOP_IMAGE_PLACEHOLDER = "images/shops/shop-placeholder.svg";

// Only real photos uploaded by the owning shop are shown; otherwise use the clean placeholder.
export function shopImage(shop) {
  return shop?.image_path || SHOP_IMAGE_PLACEHOLDER;
}

export function categoryIcon(category, size = 14) {
  return icon(category === "Salon" ? "flower" : "scissors", size);
}

export function ratingNumber(value) {
  return Number(value) || 0;
}

export function shopCard(shop) {
  const {
    id: rawId,
    name: rawName,
    average_rating,
    review_count,
    barangay,
    address,
    category: rawCategory
  } = shop;
  const id = encodeURIComponent(rawId);
  const name = escapeHtml(rawName);
  const rating = ratingNumber(average_rating);
  const reviews = Number(review_count) || 0;
  const location = escapeHtml(barangay || address || "Mati City");
  const category = escapeHtml(rawCategory);
  const image = escapeHtml(shopImage(shop));
  return `<article class="shop-card">
    <a class="shop-card-media" href="shop-details.html?id=${id}" aria-label="View ${name}">
      <img src="${image}" alt="${name} – ${category} in Mati City" loading="lazy">
      <span class="shop-card-category">${categoryIcon(rawCategory, 14)} ${category}</span>
    </a>
    <div class="shop-card-body">
      <h3><a href="shop-details.html?id=${id}">${name}</a></h3>
      <div class="shop-card-rating">
        ${starsMarkup(rating, 13)}
        <strong>${rating.toFixed(1)}</strong>
        <span>(${reviews} review${reviews === 1 ? "" : "s"})</span>
      </div>
      <p class="shop-card-location">${icon("pin", 14)} ${location}</p>
      <div class="shop-card-foot">
        <span class="shop-card-price">${escapeHtml(priceRange(shop))}</span>
        <a class="shop-card-link" href="shop-details.html?id=${id}">View Details ${icon("arrow", 14)}</a>
      </div>
    </div>
  </article>`;
}

export function mapShopItem(shop) {
  const id = encodeURIComponent(shop.id);
  const rating = ratingNumber(shop.average_rating);
  return `<a class="map-shop-item" href="shop-details.html?id=${id}">
    <img src="${escapeHtml(shopImage(shop))}" alt="" loading="lazy">
    <span class="map-shop-copy">
      <strong>${escapeHtml(shop.name)}</strong>
      <span>${icon("star", 12)} ${rating.toFixed(1)} · ${escapeHtml(shop.barangay || "Mati City")}</span>
      <small>${escapeHtml(priceRange(shop))}</small>
    </span>
    <span class="map-shop-arrow">${icon("arrow", 14)}</span>
  </a>`;
}

export function mapShowcase({ shops = [], mapId, title = "Shop Locations in Mati City", allHref = "shops.html", ctaLabel = "View all shops", limit = 4 }) {
  const visible = shops.slice(0, limit);
  const total = shops.length;
  return `<div class="map-showcase">
    <aside class="map-side-panel">
      <span class="eyebrow">Interactive map</span>
      <h2>${escapeHtml(title)}</h2>
      <p class="muted">Browse trusted local spots around Mati City. Select a listing or a map pin to see its services and details.</p>
      <div class="map-legend">
        <span class="legend-pill">${icon("scissors", 14)} Barbershop</span>
        <span class="legend-pill">${icon("flower", 14)} Salon</span>
      </div>
      <div class="map-shop-list">${visible.length ? visible.map(mapShopItem).join("") : '<div class="empty map-empty">No approved shops match this view yet.</div>'}</div>
      ${allHref ? `<a class="btn btn-outline btn-block" href="${allHref}">${escapeHtml(ctaLabel)} ${icon("arrow", 15)}</a>` : ""}
    </aside>
    <div class="map-panel map-showcase-panel">
      <div class="map-panel-header"><span><span class="map-live-dot"></span> MATI CITY MAP</span><small>${total} approved ${total === 1 ? "shop" : "shops"}</small></div>
      <div id="${mapId}" class="locator-map locator-map-large" role="application" aria-label="Map of approved barbershops and salons in Mati City"></div>
      <div class="map-attribution-note">OpenStreetMap map data, cached through this app with a built-in local fallback map. Pins use the shop’s saved location; select one for details and directions.</div>
    </div>
  </div>`;
}

export function statCard(iconName, label, value, note = "") {
  return `<article class="stat-card">
    <span class="stat-icon">${icon(iconName, 22)}</span>
    <div class="stat-copy"><small>${escapeHtml(label)}</small><strong>${escapeHtml(String(value))}</strong>${note ? `<span>${escapeHtml(note)}</span>` : ""}</div>
  </article>`;
}

export function reviewCard(review, { showShop = false } = {}) {
  const rating = Number(review.rating) || 0;
  const name = review.reviewer_name || "Customer";
  const shopLine = showShop && review.shop_name
    ? ` · <a class="review-shop-link" href="shop-details.html?id=${encodeURIComponent(review.shop_id)}">${escapeHtml(review.shop_name)}</a>`
    : "";
  return `<article class="review-card">
    <div class="review-card-head">
      <span class="review-avatar" aria-hidden="true">${escapeHtml(initials(name))}</span>
      <div class="review-author">
        <strong>${escapeHtml(name)}${shopLine}</strong>
        <span class="review-meta">${starsMarkup(rating, 13)} <small>${rating.toFixed(1)} · ${escapeHtml(formatDate(review.created_at))}</small></span>
      </div>
    </div>
    <p class="review-text">${escapeHtml(review.comment || "No written comment.")}</p>
  </article>`;
}

export function infoRow(iconName, label, valueHtml) {
  return `<div class="info-row">
    <span class="info-row-icon">${icon(iconName, 18)}</span>
    <div><span class="info-row-label">${escapeHtml(label)}</span><div class="info-row-value">${valueHtml}</div></div>
  </div>`;
}
