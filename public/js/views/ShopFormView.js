import { View } from "./View.js";
import { escapeHtml } from "../logic.js";
import { renderShopMap } from "../map.js";

function serviceField(service, index) {
  return `<div class="service-entry">
    <div class="field"><label for="service-name-${index}">Service</label><input id="service-name-${index}" name="serviceName" value="${escapeHtml(service?.name || "")}" maxlength="120" required><small class="field-error" data-error-for="service-name-${index}"></small></div>
    <div class="field"><label for="service-description-${index}">Details</label><input id="service-description-${index}" name="serviceDescription" value="${escapeHtml(service?.description || "")}" maxlength="255" placeholder="Optional"><small class="field-error" data-error-for="service-description-${index}"></small></div>
    <div class="field"><label for="service-price-${index}">Price (PHP)</label><input id="service-price-${index}" name="servicePrice" type="number" min="0" step="0.01" value="${escapeHtml(service?.price ?? "")}" required><small class="field-error" data-error-for="service-price-${index}"></small></div>
    <div class="field"><label for="service-duration-${index}">Minutes</label><input id="service-duration-${index}" name="serviceDuration" type="number" min="1" max="1440" step="1" value="${escapeHtml(service?.duration_minutes ?? "")}" placeholder="Optional"><small class="field-error" data-error-for="service-duration-${index}"></small></div>
    <button class="btn btn-remove-service remove-service" type="button" aria-label="Remove service">Remove</button>
  </div>`;
}

export class ShopFormView extends View {
  render(shop = null) {
    const timeRange = String(shop?.opening_hours || "").match(/^(\d{2}:\d{2})-(\d{2}:\d{2})$/);
    const categoryId = shop?.category_id || (shop?.category === "Salon" ? 2 : shop ? 1 : "");
    const services = Array.isArray(shop?.services) && shop.services.length ? shop.services : [null];
    const homeServiceEnabled = Number(shop?.home_service_available) === 1;
    const hasLocation = shop?.latitude !== null && shop?.latitude !== undefined &&
      shop?.longitude !== null && shop?.longitude !== undefined;
    super.render(`<main class="section form-page"><div class="container">
      <div class="form-page-head">
        <a class="back-link" href="owner-dashboard.html">← Back to dashboard</a>
        <span class="eyebrow">For local business owners</span>
        <h1>${shop ? "Update your listing" : "List your barbershop or salon"}</h1>
        <p class="muted">Share your services and location. Changes are checked by an administrator before appearing publicly.</p>
      </div>
      <form id="shop-form" class="card form-card" novalidate>
        <div class="form-grid">
          <div class="field"><label for="shop-name">Business name</label><input id="shop-name" name="name" value="${escapeHtml(shop?.name || "")}" required maxlength="160"><small class="field-error" data-error-for="name"></small></div>
          <div class="field"><label for="shop-category">Business type</label><select id="shop-category" name="categoryId" required><option value="">Select category</option><option value="1" ${String(categoryId) === "1" ? "selected" : ""}>Barbershop</option><option value="2" ${String(categoryId) === "2" ? "selected" : ""}>Salon</option></select><small class="field-error" data-error-for="categoryId"></small></div>
        </div>
        <div class="field"><label for="shop-description">About your business</label><textarea id="shop-description" name="description" rows="4" required maxlength="2000">${escapeHtml(shop?.description || "")}</textarea><small class="field-error" data-error-for="description"></small></div>
        <div class="form-grid">
          <div class="field"><label for="shop-address">Street address</label><input id="shop-address" name="address" value="${escapeHtml(shop?.address || "")}" required maxlength="255"><small class="field-error" data-error-for="address"></small></div>
          <div class="field"><label for="shop-barangay">Barangay</label><input id="shop-barangay" name="barangay" value="${escapeHtml(shop?.barangay || "")}" maxlength="120"><small class="field-error" data-error-for="barangay"></small></div>
        </div>
        <div class="form-grid">
          <div class="field"><label for="shop-phone">Contact phone</label><input id="shop-phone" name="phone" type="tel" value="${escapeHtml(shop?.phone || "")}" maxlength="30" placeholder="09XXXXXXXXX or +639XXXXXXXXX"><small class="field-error" data-error-for="phone"></small></div>
          <div class="field"><span class="field-label">Business hours</span><div class="hours-fields"><div><label for="opening-time">Opens</label><input id="opening-time" name="openingTime" type="time" value="${timeRange?.[1] || ""}" required><small class="field-error" data-error-for="openingTime"></small></div><div><label for="closing-time">Closes</label><input id="closing-time" name="closingTime" type="time" value="${timeRange?.[2] || ""}" required><small class="field-error" data-error-for="closingTime"></small></div></div></div>
        </div>
        <h2 class="form-subheading">Chair availability</h2>
        <p class="field-hint">Update how many chairs are free for walk-in customers right now.</p>
        <div class="form-grid">
          <div class="field"><label for="total-chairs">Total chairs</label><input id="total-chairs" name="totalChairs" type="number" min="1" max="500" step="1" value="${Number(shop?.total_chairs) || 1}" required><small class="field-error" data-error-for="totalChairs"></small></div>
          <div class="field"><label for="available-chairs">Available chairs now</label><input id="available-chairs" name="availableChairs" type="number" min="0" max="500" step="1" value="${Number.isInteger(Number(shop?.available_chairs)) ? Number(shop.available_chairs) : 1}" required><small class="field-error" data-error-for="availableChairs"></small></div>
        </div>
        <fieldset class="home-service-fieldset">
          <legend>At-home appointments</legend>
          <label class="home-service-toggle"><input id="home-service-available" name="homeServiceAvailable" type="checkbox" aria-controls="home-service-options" ${homeServiceEnabled ? "checked" : ""}><span><strong>Accept home-service requests</strong><small>Customers can request one of your listed services at their home.</small></span></label>
          <div id="home-service-options" class="home-service-options" ${homeServiceEnabled ? "" : "hidden"}>
            <div class="field"><label for="home-service-area">Service coverage</label><input id="home-service-area" name="homeServiceArea" value="${escapeHtml(shop?.home_service_area || "")}" maxlength="255" placeholder="Barangays or areas you serve"><small class="field-hint">List the barangays or areas where you can travel.</small><small class="field-error" data-error-for="homeServiceArea"></small></div>
            <div class="field"><label for="home-service-fee">Travel fee (PHP)</label><input id="home-service-fee" name="homeServiceFee" type="number" min="0" max="999999.99" step="0.01" value="${Number(shop?.home_service_fee) || 0}" required><small class="field-hint">Customers see this fee before they send a request.</small><small class="field-error" data-error-for="homeServiceFee"></small></div>
          </div>
        </fieldset>
        <fieldset class="services-fieldset"><legend>Services and pricing</legend><p class="field-hint">Add the services customers can book or ask for at your shop.</p><div id="services-list">${services.map((service, index) => serviceField(service, index)).join("")}</div><small class="field-error" data-error-for="services"></small><button class="btn btn-outline add-service" type="button">+ Add a service</button></fieldset>
        <fieldset class="shop-photos-fieldset" id="shop-photos">
          <legend>Shop photos</legend>
          <p class="field-hint">Upload real photos of your storefront, interior, or team. Shop photos are used only in your shop’s gallery and details — never as page backgrounds, and they stay separate from your personal profile picture.</p>
          <div id="shop-photo-manager" class="shop-photo-manager"></div>
        </fieldset>
        <h2 class="form-subheading">Pin your location</h2>
        <p class="field-hint">Click the map at your entrance. The pin helps nearby customers find your shop.</p>
        <div id="shop-location-map" class="location-map" role="application" aria-label="Choose your shop location on the map"></div>
        <div class="form-grid coordinate-fields">
          <div class="field"><label for="shop-latitude">Latitude</label><input id="shop-latitude" name="latitude" type="number" min="-90" max="90" step="any" value="${escapeHtml(shop?.latitude ?? "")}" readonly><small class="field-error" data-error-for="latitude"></small></div>
          <div class="field"><label for="shop-longitude">Longitude</label><input id="shop-longitude" name="longitude" type="number" min="-180" max="180" step="any" value="${escapeHtml(shop?.longitude ?? "")}" readonly><small class="field-error" data-error-for="longitude"></small></div>
        </div>
        <p class="field-hint">${hasLocation ? "Click the map to move your current pin." : "A map pin is optional, but it helps customers navigate to your shop."}</p>
        <div id="form-message" aria-live="polite"></div>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${shop ? "Save changes for review" : "Submit for approval"}</button></div>
      </form></div></main>`);

    const latitudeInput = this.root.querySelector("#shop-latitude");
    const longitudeInput = this.root.querySelector("#shop-longitude");
    const totalChairsInput = this.root.querySelector("#total-chairs");
    const availableChairsInput = this.root.querySelector("#available-chairs");
    const homeServiceInput = this.root.querySelector("#home-service-available");
    const homeServiceAreaInput = this.root.querySelector("#home-service-area");
    const homeServiceOptions = this.root.querySelector("#home-service-options");
    availableChairsInput.max = totalChairsInput.value || "1";
    homeServiceAreaInput.required = homeServiceEnabled;
    this.addHandler("input", "#total-chairs", () => { availableChairsInput.max = totalChairsInput.value || "1"; });
    this.addHandler("change", "#home-service-available", () => {
      homeServiceOptions.hidden = !homeServiceInput.checked;
      homeServiceAreaInput.required = homeServiceInput.checked;
    });
    let serviceCounter = services.length;
    this.addHandler("click", ".add-service", (event) => {
      event.preventDefault();
      this.root.querySelector("#services-list").insertAdjacentHTML("beforeend", serviceField(null, serviceCounter++));
    });
    this.addHandler("click", ".remove-service", (event, target) => {
      event.preventDefault();
      const entries = this.root.querySelectorAll(".service-entry");
      if (entries.length > 1) target.closest(".service-entry").remove();
    });
    renderShopMap(this.root.querySelector("#shop-location-map"), [], {
      latitude: shop?.latitude,
      longitude: shop?.longitude,
      onPick(latitude, longitude) {
        latitudeInput.value = latitude.toFixed(6);
        longitudeInput.value = longitude.toFixed(6);
      }
    });
  }
}
