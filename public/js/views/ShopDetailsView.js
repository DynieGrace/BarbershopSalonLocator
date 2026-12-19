import { View } from "./View.js";
import { icon, starsMarkup } from "../icons.js";
import { escapeHtml, formatPrice, formatHours, filterServices, sortServices, summarizeServicePrices } from "../logic.js";
import { categoryIcon, infoRow, ratingNumber, reviewCard, shopImage } from "./partials.js";

function localDateValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function homeServiceSection(shop, user, services) {
  if (Number(shop.home_service_available) !== 1) return "";
  const fee = Number(shop.home_service_fee) || 0;
  const feeText = fee ? formatPrice(fee) : "No additional travel fee";
  const coverage = escapeHtml(shop.home_service_area || "Confirm with the shop");

  if (user?.role !== "customer") {
    const accountMessage = user
      ? "Home-service requests are available to customer accounts."
      : "Sign in with a customer account to request a visit.";
    return `<section class="card detail-block home-service-card" id="home-service">
      <span class="eyebrow">At-home appointments</span>
      <h2>${icon("home", 20)} Home Service Available</h2>
      <p class="muted">This shop can bring its services to your location.</p>
      <div class="home-service-summary"><span><strong>Coverage</strong>${coverage}</span><span><strong>Travel fee</strong>${escapeHtml(feeText)}</span></div>
      <p class="muted">${accountMessage}</p>
      ${user ? "" : '<a class="btn btn-primary btn-block" href="login.html">Sign in to request</a>'}
    </section>`;
  }

  return `<section class="card detail-block home-service-card" id="home-service">
    <span class="eyebrow">At-home appointments</span>
    <h2>${icon("home", 20)} Request a Home Visit</h2>
    <p class="muted">Send your preferred time and address. The shop will confirm before the appointment is booked.</p>
    <div class="home-service-summary"><span><strong>Coverage</strong>${coverage}</span><span><strong>Travel fee</strong>${escapeHtml(feeText)}</span></div>
    ${services.length ? `<form id="home-service-form" class="home-service-form" novalidate>
      <div class="field"><label for="request-service">Service</label><select id="request-service" name="serviceId" required><option value="">Choose a service</option>${services.map((service) => `<option value="${encodeURIComponent(service.id)}">${escapeHtml(service.name)} · ${escapeHtml(formatPrice(service.price))}</option>`).join("")}</select><small class="field-error" data-error-for="serviceId"></small></div>
      <div class="form-grid form-grid-tight"><div class="field"><label for="requested-date">Preferred date</label><input id="requested-date" name="requestedDate" type="date" min="${localDateValue()}" required><small class="field-error" data-error-for="requestedDate"></small></div><div class="field"><label for="requested-time">Preferred time</label><input id="requested-time" name="requestedTime" type="time" required><small class="field-error" data-error-for="requestedTime"></small></div></div>
      <div class="field"><label for="home-address">Home address</label><input id="home-address" name="homeAddress" maxlength="255" autocomplete="street-address" placeholder="House number, street, and landmark" required><small class="field-error" data-error-for="homeAddress"></small></div>
      <div class="form-grid form-grid-tight"><div class="field"><label for="home-barangay">Barangay</label><input id="home-barangay" name="barangay" maxlength="120" autocomplete="address-level3" required><small class="field-error" data-error-for="barangay"></small></div><div class="field"><label for="customer-phone">Contact number</label><input id="customer-phone" name="customerPhone" type="tel" value="${escapeHtml(user.phone || "")}" maxlength="30" autocomplete="tel" placeholder="09XXXXXXXXX or +639XXXXXXXXX" required><small class="field-error" data-error-for="customerPhone"></small></div></div>
      <div class="field"><label for="customer-note">Notes for the shop <span class="field-optional">(optional)</span></label><textarea id="customer-note" name="customerNote" rows="3" maxlength="1000" placeholder="Gate instructions or other details"></textarea><small class="field-error" data-error-for="customerNote"></small></div>
      <div id="home-service-message" aria-live="polite"></div>
      <button class="btn btn-primary btn-block" type="submit">Send Request</button>
    </form>` : '<div class="empty">This shop has not added any bookable services yet.</div>'}
  </section>`;
}

function visitCard(shop, availabilityKnown, availableChairs, mapLink) {
  return `<section class="card detail-block visit-card">
    <span class="eyebrow">Before you go</span>
    <h2>Plan Your Visit</h2>
    <div class="visit-list">
      <div class="visit-item"><span class="visit-icon">${icon("pin", 17)}</span><div><strong>Address</strong><p>${escapeHtml(shop.address || "Mati City")}${shop.barangay ? `, ${escapeHtml(shop.barangay)}` : ""}</p></div></div>
      <div class="visit-item"><span class="visit-icon">${icon("clock", 17)}</span><div><strong>Business hours</strong><p>${escapeHtml(formatHours(shop.opening_hours))}</p></div></div>
      <div class="visit-item"><span class="visit-icon">${icon("users", 17)}</span><div><strong>Walk-in chairs</strong><p>${availabilityKnown ? `${availableChairs} of ${Number(shop.total_chairs) || 0} chairs free right now` : "Availability not reported by the shop"}</p></div></div>
      ${shop.phone ? `<div class="visit-item"><span class="visit-icon">${icon("phone", 17)}</span><div><strong>Contact</strong><p><a href="tel:${escapeHtml(shop.phone)}">${escapeHtml(shop.phone)}</a></p></div></div>` : ""}
    </div>
    ${mapLink}
  </section>`;
}

export class ShopDetailsView extends View {
  render(state) {
    const shop = state.shop;
    if (!shop) return this.renderSpinner();
    const user = state.user;
    const services = sortServices(filterServices(shop.services || []), "name");
    const reviews = shop.reviews || [];
    const reviewCount = reviews.length;
    const avgRating = reviewCount ? reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0) / reviewCount : 0;
    const availabilityKnown = shop.available_chairs !== null && shop.available_chairs !== undefined;
    const availableChairs = Number(shop.available_chairs) || 0;
    const hasLocation = shop.latitude !== null && shop.latitude !== undefined &&
      shop.longitude !== null && shop.longitude !== undefined;
    const directionsUrl = hasLocation
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.latitude},${shop.longitude}`)}`
      : "";
    const mapLink = hasLocation
      ? `<a class="btn btn-outline btn-block" href="${directionsUrl}" target="_blank" rel="noopener noreferrer">${icon("directions", 16)} Open in Google Maps</a>`
      : "";
    const priceSummary = summarizeServicePrices(services);
    const feeRange = priceSummary
      ? (priceSummary.lowest === priceSummary.highest
        ? formatPrice(priceSummary.lowest)
        : `${formatPrice(priceSummary.lowest)} - ${formatPrice(priceSummary.highest)}`)
      : "Not listed";
    const serviceNames = services.length ? services.map((service) => escapeHtml(service.name)).join(", ") : "No services listed yet";
    const images = Array.isArray(shop.images) && shop.images.length
      ? shop.images.map((image) => image.image_path).filter(Boolean)
      : [shopImage(shop)];
    const gallery = images.length ? images : [shopImage(shop)];
    const name = escapeHtml(shop.name);

    const bookmarkButton = user?.role === "customer"
      ? `<button type="button" class="btn btn-bookmark bookmark-button${shop.bookmarked ? " is-saved" : ""}" data-id="${encodeURIComponent(shop.id)}" data-saved="${shop.bookmarked ? "1" : "0"}" aria-pressed="${Boolean(shop.bookmarked)}">${icon("heart", 16)} <span>${shop.bookmarked ? "Saved" : "Save Shop"}</span></button>`
      : !user
        ? `<a class="btn btn-bookmark" href="login.html">${icon("heart", 16)} <span>Save Shop</span></a>`
        : "";

    const ratingMarkup = reviewCount
      ? `${starsMarkup(avgRating, 16, true)} <strong>${avgRating.toFixed(1)}</strong> <span>(${reviewCount} review${reviewCount === 1 ? "" : "s"})</span>`
      : `<span class="muted">No reviews yet</span>`;

    const availabilityPill = !availabilityKnown
      ? '<span class="availability-pill is-unknown">Availability not reported</span>'
      : availableChairs
        ? `<span class="availability-pill is-open">${icon("check", 14)} ${availableChairs} ${availableChairs === 1 ? "chair" : "chairs"} available</span>`
        : '<span class="availability-pill is-full">Currently full</span>';

    const reviewFormMarkup = user?.role === "customer"
      ? `<form id="review-form" class="review-form" novalidate>
          <h3>Write a Review</h3>
          <p class="muted">Share your experience to help other customers in Mati.</p>
          <div class="field"><label for="review-rating">Your rating</label><select id="review-rating" name="rating" required><option value="5">5 - Excellent</option><option value="4">4 - Good</option><option value="3">3 - Average</option><option value="2">2 - Fair</option><option value="1">1 - Poor</option></select><small class="field-error" data-error-for="rating"></small></div>
          <div class="field"><label for="review-comment">Comment</label><textarea id="review-comment" name="comment" rows="4" maxlength="1000" placeholder="Tell us about the service, staff, and atmosphere..."></textarea><small class="field-error" data-error-for="comment"></small></div>
          <div id="review-message" aria-live="polite"></div>
          <button class="btn btn-primary btn-block" type="submit">Submit Review ${icon("arrow", 15)}</button>
        </form>`
      : `<div class="review-cta">
          <span class="contact-icon">${icon("message", 22)}</span>
          <h3>${user ? "Customer reviews only" : "Share your experience"}</h3>
          <p class="muted">${user ? "Only customer accounts can submit reviews for shops." : "Sign in as a customer to write a review and save your favorite shops."}</p>
          ${user ? "" : '<a class="btn btn-primary btn-block" href="login.html">Sign in to review</a>'}
        </div>`;

    super.render(`
      <main class="detail-page">
        <div class="container detail-crumb-row"><a class="back-link" href="shops.html">${icon("arrow", 15)} Back to shops</a></div>
        <section class="section detail-section-wrap">
          <div class="container">
            <div class="detail-top">
              <section class="card detail-gallery" aria-label="${name} photo gallery">
                <div class="gallery-main"><img id="gallery-main" src="${escapeHtml(gallery[0])}" alt="${name} – ${escapeHtml(shop.category)} in Mati City"></div>
                ${gallery.length > 1 ? `<div class="gallery-thumbs">${gallery.map((src, index) => `<button type="button" class="gallery-thumb${index === 0 ? " is-active" : ""}" data-image="${escapeHtml(src)}" aria-label="Show photo ${index + 1} of ${gallery.length}"><img src="${escapeHtml(src)}" alt=""></button>`).join("")}</div>` : ""}
                <div class="gallery-caption">
                  <span class="badge">${categoryIcon(shop.category, 14)} ${escapeHtml(shop.category)}</span>
                  ${availabilityPill}
                </div>
              </section>

              <section class="card detail-info">
                <span class="eyebrow">${escapeHtml(shop.category)} · Mati City</span>
                <h1>${name}</h1>
                <div class="detail-rating">${ratingMarkup}</div>
                <div class="detail-info-rows">
                  ${infoRow("pin", "Location", `${escapeHtml(shop.address || "Mati City")}${shop.barangay ? ` · ${escapeHtml(shop.barangay)}` : ""}`)}
                  ${infoRow("scissors", "Services", serviceNames)}
                  ${infoRow("tag", "Service Fee", feeRange)}
                  ${infoRow("users", "Capacity", `${Number(shop.total_chairs) || 0} customers${availabilityKnown ? ` · ${availableChairs} chairs free now` : ""}`)}
                  ${infoRow("clock", "Business Hours", escapeHtml(formatHours(shop.opening_hours)))}
                  ${infoRow("phone", "Contact", shop.phone ? `<a href="tel:${escapeHtml(shop.phone)}">${escapeHtml(shop.phone)}</a>` : "Not provided")}
                </div>
                <div class="detail-actions">
                  <a class="btn btn-primary" href="#reviews">${icon("message", 16)} Write a Review</a>
                  ${hasLocation ? `<a class="btn btn-outline" href="${directionsUrl}" target="_blank" rel="noopener noreferrer">${icon("directions", 16)} Directions</a>` : ""}
                  ${bookmarkButton}
                </div>
              </section>
            </div>

            <div class="detail-lower">
              <div class="detail-main-col">
                <section class="card detail-block">
                  <span class="eyebrow">About this business</span>
                  <h2>About ${name}</h2>
                  <p class="detail-description">${escapeHtml(shop.description)}</p>
                </section>

                <section class="card detail-block" id="services">
                  <div class="block-head"><div><span class="eyebrow">Services &amp; pricing</span><h2>Services Offered</h2></div><span class="badge">${services.length} ${services.length === 1 ? "service" : "services"}</span></div>
                  ${services.length
                    ? services.map((service) => `<div class="service-row">
                        <div class="service-row-main"><span class="service-icon">${icon(shop.category === "Salon" ? "flower" : "scissors", 18)}</span><div><strong>${escapeHtml(service.name)}</strong><div class="muted">${escapeHtml(service.description || "Professional service")}${service.duration_minutes ? ` · ${Number(service.duration_minutes)} min` : ""}</div></div></div>
                        <strong class="service-price">${escapeHtml(formatPrice(service.price))}</strong>
                      </div>`).join("")
                    : '<div class="empty">No services listed yet.</div>'}
                </section>

                <section class="card detail-block reviews-block" id="reviews">
                  <div class="block-head">
                    <div><span class="eyebrow">Customer feedback</span><h2>Customer Reviews</h2></div>
                    <span class="badge">${reviewCount ? `${avgRating.toFixed(1)} ★ · ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}` : "No reviews yet"}</span>
                  </div>
                  <div class="reviews-layout">
                    <div class="review-list">${reviewCount
                      ? reviews.map((review) => reviewCard(review)).join("")
                      : `<div class="empty">No reviews yet.${user?.role === "customer" ? " Be the first to share your experience." : " Be the first to share your experience after signing in as a customer."}</div>`}
                    </div>
                    <div class="review-form-wrap">${reviewFormMarkup}</div>
                  </div>
                </section>
              </div>

              <aside class="detail-side-col">
                ${homeServiceSection(shop, user, services)}
                ${visitCard(shop, availabilityKnown, availableChairs, mapLink)}
              </aside>
            </div>
          </div>
        </section>
      </main>
    `);
  }
}
