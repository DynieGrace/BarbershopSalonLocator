import { View } from "./View.js";
import { icon, starsMarkup } from "../icons.js";
import { escapeHtml, formatPeso, formatBookingDate, formatBookingTime, calculateBookingTotal, initials, priceRange } from "../logic.js";
import { disposeShopMaps, renderShopMap } from "../map.js";
import { categoryIcon, mapShowcase, ratingNumber, reviewCard, shopCard, shopImage, statCard } from "./partials.js";

const requestStatus = {
  requested: "Awaiting shop response",
  accepted: "Confirmed",
  declined: "Declined",
  completed: "Completed",
  cancelled: "Cancelled"
};

const statusLabels = {
  approved: "Approved",
  pending: "Pending review",
  rejected: "Rejected"
};

function firstName(name) {
  return String(name || "").trim().split(/\s+/)[0] || "there";
}

function sidebarMarkup(user, role, links, footerLabel = "My Profile") {
  const roleLabel = role === "owner" ? "Shop Owner" : role === "admin" ? "Administrator" : "Customer";
  return `<aside class="sidebar">
    <a class="sidebar-brand" href="index.html"><img class="sidebar-logo" src="images/mg-logo.png" alt="MG Barbershop &amp; Salon logo" width="200" height="133"></a>
    <div class="sidebar-profile">
      ${user?.profile_image
        ? `<img class="sidebar-avatar sidebar-avatar-img" src="${escapeHtml(user.profile_image)}" alt="${escapeHtml(user.name || roleLabel)} profile picture">`
        : `<span class="sidebar-avatar" aria-hidden="true">${escapeHtml(initials(user?.name || roleLabel, "MG"))}</span>`}
      <div class="sidebar-user"><strong>${escapeHtml(user?.name || roleLabel)}</strong><small>${roleLabel}</small></div>
    </div>
    <nav class="sidebar-nav" aria-label="Dashboard navigation">
      ${links.map((link, index) => `<a href="${link.href}"${link.id ? ` id="${link.id}"` : ""}${index === 0 ? ' class="is-active"' : ""}>${icon(link.icon, 17)} <span>${escapeHtml(link.label)}</span>${link.badge ? `<em>${escapeHtml(String(link.badge))}</em>` : ""}</a>`).join("")}
    </nav>
    <div class="sidebar-footer">
      <a href="profile.html">${icon("settings", 17)} <span>${escapeHtml(footerLabel)}</span></a>
      <button type="button" class="sidebar-logout">${icon("logout", 17)} <span>Logout</span></button>
    </div>
  </aside>`;
}

function customerRequestCard(request) {
  const cancellable = ["requested", "accepted"].includes(request.status);
  const total = calculateBookingTotal(request.service_price, request.travel_fee);
  const directions = request.latitude !== null && request.longitude !== null
    ? `<a class="btn btn-outline btn-sm" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${request.latitude},${request.longitude}`)}" target="_blank" rel="noopener noreferrer">${icon("directions", 14)} Directions to shop</a>`
    : "";
  return `<article class="card appointment-card">
    <div class="appointment-card-heading">
      <div><span class="eyebrow">${escapeHtml(request.shop_name)}</span><h3>${escapeHtml(request.service_name)}</h3></div>
      <span class="request-status status-${escapeHtml(request.status)}">${escapeHtml(requestStatus[request.status] || request.status)}</span>
    </div>
    <div class="appointment-facts">
      <span><strong>Preferred visit</strong>${formatBookingDate(request.requested_date)} · ${formatBookingTime(request.requested_time)}</span>
      <span><strong>Home-service address</strong>${escapeHtml(request.home_address)}, ${escapeHtml(request.barangay)}</span>
      <span><strong>Estimated total</strong>${formatPeso(total)} <small>(${formatPeso(request.service_price)} service + ${formatPeso(request.travel_fee)} travel)</small></span>
    </div>
    ${request.response_note ? `<p class="appointment-note"><strong>Shop update:</strong> ${escapeHtml(request.response_note)}</p>` : ""}
    <div class="appointment-actions">${directions}${cancellable ? `<button class="btn btn-outline btn-sm cancel-request" data-id="${encodeURIComponent(request.id)}" type="button">Cancel request</button>` : ""}<small class="request-feedback" aria-live="polite"></small></div>
  </article>`;
}

function ownerRequestCard(request) {
  const canRespond = request.status === "requested";
  const canComplete = request.status === "accepted";
  const controls = canRespond || canComplete
    ? `<form class="request-response-form" data-id="${encodeURIComponent(request.id)}">
        <label class="sr-only" for="response-note-${encodeURIComponent(request.id)}">Optional message to ${escapeHtml(request.customer_name)}</label>
        <textarea id="response-note-${encodeURIComponent(request.id)}" name="responseNote" rows="2" maxlength="500" placeholder="Optional message for the customer">${escapeHtml(request.response_note || "")}</textarea>
        <div class="request-response-actions">
          ${canRespond ? `<button class="btn btn-primary btn-sm request-action" data-status="accepted" type="button">Accept request</button><button class="btn btn-outline btn-sm request-action" data-status="declined" type="button">Decline</button>` : ""}
          ${canComplete ? '<button class="btn btn-primary btn-sm request-action" data-status="completed" type="button">Mark completed</button>' : ""}
        </div><small class="request-feedback" aria-live="polite"></small>
      </form>`
    : "";
  return `<article class="card owner-request-card">
    <div class="appointment-card-heading">
      <div><span class="eyebrow">${escapeHtml(request.shop_name)}</span><h3>${escapeHtml(request.service_name)}</h3></div>
      <span class="request-status status-${escapeHtml(request.status)}">${escapeHtml(requestStatus[request.status] || request.status)}</span>
    </div>
    <div class="appointment-facts">
      <span><strong>Customer</strong>${escapeHtml(request.customer_name)} · <a href="tel:${escapeHtml(request.customer_phone)}">${escapeHtml(request.customer_phone)}</a></span>
      <span><strong>Requested visit</strong>${formatBookingDate(request.requested_date)} · ${formatBookingTime(request.requested_time)}</span>
      <span><strong>Home address</strong>${escapeHtml(request.home_address)}, ${escapeHtml(request.barangay)}</span>
      <span><strong>Service + travel</strong>${formatPeso(request.service_price)} + ${formatPeso(request.travel_fee)}</span>
    </div>
    ${request.customer_note ? `<p class="appointment-note"><strong>Customer notes:</strong> ${escapeHtml(request.customer_note)}</p>` : ""}
    ${request.response_note ? `<p class="appointment-note"><strong>Your response:</strong> ${escapeHtml(request.response_note)}</p>` : ""}
    ${controls}
  </article>`;
}

function bookmarkCard(shop) {
  const id = encodeURIComponent(shop.id);
  const rating = ratingNumber(shop.average_rating);
  return `<article class="card bookmark-item">
    <a class="bookmark-thumb" href="shop-details.html?id=${id}"><img src="${escapeHtml(shopImage(shop))}" alt="${escapeHtml(shop.name)}"></a>
    <div class="bookmark-body">
      <span class="badge">${categoryIcon(shop.category, 13)} ${escapeHtml(shop.category)}</span>
      <h3><a href="shop-details.html?id=${id}">${escapeHtml(shop.name)}</a></h3>
      <div class="shop-card-rating">${starsMarkup(rating, 13)} <strong>${rating.toFixed(1)}</strong> <span>(${Number(shop.review_count) || 0})</span></div>
      <p class="shop-card-location">${icon("pin", 14)} ${escapeHtml(shop.barangay || "Mati City")} · ${escapeHtml(priceRange(shop))}</p>
      <div class="bookmark-actions">
        <a class="btn btn-outline btn-sm" href="shop-details.html?id=${id}">View Details ${icon("arrow", 14)}</a>
        <button class="btn btn-ghost btn-sm remove-bookmark" data-id="${id}" type="button" title="Remove bookmark">${icon("trash", 14)} Remove</button>
      </div>
    </div>
  </article>`;
}

function ownerStatusCard(shop) {
  const id = encodeURIComponent(shop.id);
  const status = shop.status || "pending";
  const message = status === "approved"
    ? "Your shop is now visible on the map!"
    : status === "pending"
      ? "Waiting for administrator review. You’ll appear in the directory once approved."
      : `Needs updates${shop.rejection_reason ? `: ${escapeHtml(shop.rejection_reason)}` : ". Edit your listing and resubmit."}`;
  const rating = ratingNumber(shop.average_rating);
  return `<article class="status-card">
    <img class="status-thumb" src="${escapeHtml(shopImage(shop))}" alt="${escapeHtml(shop.name)}">
    <div class="status-body">
      <div class="status-top">
        <div><span class="eyebrow">${categoryIcon(shop.category, 13)} ${escapeHtml(shop.category)}</span><h3>${escapeHtml(shop.name)}</h3></div>
        <span class="status-pill status-${escapeHtml(status)}">${escapeHtml(statusLabels[status] || status)}</span>
      </div>
      <p class="status-note">${status === "rejected" && shop.rejection_reason ? `Needs updates: ${escapeHtml(shop.rejection_reason)}` : message}</p>
      <div class="status-meta">
        <span>${icon("star", 14)} ${rating.toFixed(1)} · ${Number(shop.review_count) || 0} reviews</span>
        <span>${icon("users", 14)} ${Number(shop.available_chairs) || 0} of ${Number(shop.total_chairs) || 0} chairs free</span>
      </div>
      <div class="status-actions">
        <a class="btn btn-outline btn-sm" href="edit-shop.html?id=${id}">${icon("edit", 14)} Edit Listing</a>
        <a class="btn btn-outline btn-sm" href="edit-shop.html?id=${id}#shop-photos">${icon("image", 14)} Shop Photos</a>
        ${status === "approved" ? `<a class="btn btn-outline btn-sm" href="shop-details.html?id=${id}">View Public Page ${icon("arrow", 14)}</a>` : ""}
      </div>
    </div>
  </article>`;
}

function quickAction(href, iconName, title, detail) {
  return `<a class="quick-action" href="${href}"><span class="quick-icon">${icon(iconName, 19)}</span><span><strong>${escapeHtml(title)}</strong><small>${escapeHtml(detail)}</small></span>${icon("arrow", 15)}</a>`;
}

export class DashboardView extends View {
  render(state) {
    disposeShopMaps(this.root);
    const user = state.user;
    const role = user?.role;
    const ownerShops = state.ownerShops || [];
    const ownerRequests = state.ownerRequests || [];
    const ownerReviews = state.ownerReviews || [];
    const customerRequests = state.customerRequests || [];
    const availableShops = state.shops || [];
    const bookmarks = state.bookmarks || [];
    const customerReviews = state.customerReviews || [];

    if (role === "owner") {
      const firstShop = ownerShops[0];
      const editHref = firstShop ? `edit-shop.html?id=${encodeURIComponent(firstShop.id)}` : "add-shop.html";
      const totalReviews = ownerShops.reduce((sum, shop) => sum + (Number(shop.review_count) || 0), 0);
      const weighted = ownerShops.reduce((sum, shop) => sum + ratingNumber(shop.average_rating) * (Number(shop.review_count) || 0), 0);
      const avgRating = totalReviews ? weighted / totalReviews : 0;
      const newRequests = ownerRequests.filter((request) => request.status === "requested").length;
      const statusPriority = { pending: 0, rejected: 1, approved: 2 };
      const statusShops = [...ownerShops].sort((a, b) => (statusPriority[a.status] ?? 3) - (statusPriority[b.status] ?? 3));

      super.render(`<main class="dashboard-shell">
        ${sidebarMarkup(user, "owner", [
          { href: "#overview", icon: "dashboard", label: "Dashboard" },
          { href: "#listings", icon: "store", label: "My Shop" },
          { href: "#requests", icon: "calendar", label: "Appointments", badge: newRequests || "" },
          { href: "#reviews", icon: "star", label: "Reviews" },
          { href: "#map", icon: "pin", label: "Shop Map" }
        ], "Settings")}
        <div class="dashboard-main"><div class="dashboard-content">
          <div class="dashboard-heading" id="overview">
            <div><span class="eyebrow">Shop Owner Dashboard</span><h1>Shop Owner Dashboard</h1><p class="muted">Welcome back, ${escapeHtml(firstName(user.name))}! Manage your shop and services.</p></div>
            <a class="btn btn-primary" href="add-shop.html">${icon("plus", 16)} Add a Shop</a>
          </div>

          <div class="stat-row">
            ${statCard("store", "My Shops", ownerShops.length, `${ownerShops.filter((shop) => shop.status === "approved").length} visible in directory`)}
            ${statCard("message", "Total Reviews", totalReviews, "Across all your listings")}
            ${statCard("star", "Average Rating", totalReviews ? avgRating.toFixed(1) : "—", totalReviews ? `${totalReviews} customer ratings` : "No ratings yet")}
            ${statCard("calendar", "New Requests", newRequests, "Home-service requests to answer")}
          </div>

          <div class="dash-two-col">
            <section class="card dash-panel">
              <div class="dash-section-head"><div><span class="eyebrow">Visibility</span><h2>Your Shop Status</h2></div><span class="badge">${ownerShops.length} ${ownerShops.length === 1 ? "listing" : "listings"}</span></div>
              <div class="status-list">${statusShops.length ? statusShops.map(ownerStatusCard).join("") : `<div class="empty"><h3>No shop listed yet</h3><p>Create your first listing so customers in Mati City can find you.</p><a class="btn btn-primary" href="add-shop.html">Add a Shop</a></div>`}</div>
            </section>
            <section class="card dash-panel">
              <div class="dash-section-head"><div><span class="eyebrow">Shortcuts</span><h2>Quick Actions</h2></div></div>
              <div class="quick-actions">
                ${quickAction(editHref, "edit", "Update Shop Info", "Edit details, hours, and map pin")}
                ${quickAction(`${editHref}#shop-photos`, "image", "Manage Shop Photos", "Upload, replace, or remove shop photos")}
                ${quickAction(editHref, "scissors", "Manage Services", "Add or update services and prices")}
                ${quickAction("#reviews", "message", "View Reviews", "Read what customers are saying")}
                ${quickAction("add-shop.html", "plus", "Add New Shop", "Submit another local business")}
              </div>
            </section>
          </div>

          <section class="dash-section" id="requests">
            <div class="dash-section-head"><div><span class="eyebrow">Appointments</span><h2>Home-Service Requests</h2><p class="muted">Review the preferred time, service, and customer location. A request is not confirmed until you accept it.</p></div><span class="badge">${ownerRequests.length} total</span></div>
            <div class="request-list">${ownerRequests.length ? ownerRequests.map(ownerRequestCard).join("") : '<div class="empty card">No home-service requests yet. Enable at-home appointments on an approved listing to receive requests.</div>'}</div>
          </section>

          <section class="dash-section" id="reviews">
            <div class="dash-section-head"><div><span class="eyebrow">Customer feedback</span><h2>Your Reviews</h2><p class="muted">The latest reviews left for your shops by customers.</p></div><a class="text-link" href="profile.html">Account settings ${icon("arrow", 14)}</a></div>
            <div class="review-grid">${ownerReviews.length ? ownerReviews.map((review) => reviewCard(review, { showShop: true })).join("") : '<div class="empty card">No reviews yet. Once customers review your approved shops, they’ll show up here.</div>'}</div>
          </section>

          <section class="dash-section" id="listings">
            <div class="dash-section-head"><div><span class="eyebrow">Manage your business</span><h2>Your Listings</h2><p class="muted">Update walk-in chair availability or edit your shop details.</p></div><a class="btn btn-outline btn-sm" href="add-shop.html">${icon("plus", 15)} New Listing</a></div>
            <div class="card table-card"><div class="table-wrap"><table>
              <thead><tr><th>Shop</th><th>Type</th><th>Status</th><th>Chairs available</th><th>Home service</th><th>Actions</th></tr></thead>
              <tbody>${ownerShops.length ? ownerShops.map((shop) => `<tr>
                <td><div class="table-shop"><img src="${escapeHtml(shopImage(shop))}" alt=""><div><strong>${escapeHtml(shop.name)}</strong>${shop.rejection_reason ? `<small class="rejection-note">Review note: ${escapeHtml(shop.rejection_reason)}</small>` : `<small>${escapeHtml(shop.barangay || "Mati City")}</small>`}</div></div></td>
                <td>${escapeHtml(shop.category)}</td>
                <td><span class="status-pill status-${escapeHtml(shop.status)}">${escapeHtml(statusLabels[shop.status] || shop.status)}</span></td>
                <td><form class="availability-form" data-id="${encodeURIComponent(shop.id)}" novalidate><label class="sr-only" for="chairs-${encodeURIComponent(shop.id)}">Available chairs at ${escapeHtml(shop.name)}</label><input id="chairs-${encodeURIComponent(shop.id)}" name="availableChairs" type="number" min="0" max="${Number(shop.total_chairs) || 1}" value="${Number(shop.available_chairs) || 0}" required><button class="btn btn-outline btn-sm" type="submit">Save</button><small id="availability-message-${encodeURIComponent(shop.id)}" class="availability-message" aria-live="polite"></small></form></td>
                <td>${Number(shop.home_service_available) === 1 ? `<span class="availability-open">${icon("check", 13)} On</span><small class="listing-subdetail">${escapeHtml(shop.home_service_area || "")}</small>` : '<span class="muted">Off</span>'}</td>
                <td><div class="table-actions"><a class="btn btn-outline btn-sm" href="edit-shop.html?id=${encodeURIComponent(shop.id)}">${icon("edit", 14)} Edit</a>${shop.status === "approved" ? `<a class="btn btn-outline btn-sm" href="shop-details.html?id=${encodeURIComponent(shop.id)}">View</a>` : ""}<button class="btn btn-danger btn-sm delete-shop" data-id="${encodeURIComponent(shop.id)}" data-name="${escapeHtml(shop.name)}" type="button">${icon("trash", 14)} Delete</button></div></td>
              </tr>`).join("") : '<tr><td colspan="6" class="muted">No listings yet. Add a shop to get started.</td></tr>'}</tbody>
            </table></div></div>
            <p class="field-hint">Chair availability saves immediately and does not require another listing review. Deleting a listing removes its services, reviews, and requests.</p>
          </section>

          <section class="dash-section" id="map">
            <div class="dash-section-head"><div><span class="eyebrow">Your locations</span><h2>Shop Map</h2><p class="muted">Pins show the map locations saved on your listings.</p></div></div>
            <div class="map-panel">
              <div class="map-panel-header"><span><span class="map-live-dot"></span> MATI CITY MAP</span><small>${ownerShops.length} ${ownerShops.length === 1 ? "listing" : "listings"}</small></div>
              <div id="owner-map" class="locator-map dashboard-map" role="application" aria-label="Map of your shop locations"></div>
              <div class="map-attribution-note">OpenStreetMap tiles are cached through this app with a built-in local fallback map. Only listings with saved coordinates appear.</div>
            </div>
          </section>
        </div></div>
      </main>`);
      renderShopMap(this.root.querySelector("#owner-map"), ownerShops);
      return;
    }

    const recommended = [...availableShops]
      .sort((a, b) => (Number(Number(b.available_chairs) > 0) - Number(Number(a.available_chairs) > 0)) || (ratingNumber(b.average_rating) - ratingNumber(a.average_rating)))
      .slice(0, 3);

    super.render(`<main class="dashboard-shell">
      ${sidebarMarkup(user, "customer", [
        { href: "#overview", icon: "dashboard", label: "My Dashboard" },
        { href: "#bookmarks", icon: "bookmark", label: "My Bookmarks", badge: bookmarks.length || "" },
        { href: "#reviews", icon: "message", label: "My Reviews", badge: customerReviews.length || "" },
        { href: "#requests", icon: "calendar", label: "My Requests", badge: customerRequests.length || "" },
        { href: "#map", icon: "pin", label: "Shop Map" }
      ], "My Profile")}
      <div class="dashboard-main"><div class="dashboard-content">
        <div class="dashboard-heading" id="overview">
          <div><span class="eyebrow">Customer Dashboard</span><h1>My Dashboard</h1><p class="muted">Welcome back, ${escapeHtml(firstName(user.name))}! Find your next favorite grooming spot in Mati City.</p></div>
          <a class="btn btn-primary" href="shops.html">${icon("search", 16)} Explore Shops</a>
        </div>

        <div class="stat-row">
          ${statCard("bookmark", "Bookmarks", bookmarks.length, "Saved shops")}
          ${statCard("message", "My Reviews", customerReviews.length, "Reviews you’ve written")}
          ${statCard("calendar", "My Requests", customerRequests.length, "Home-service requests")}
          ${statCard("store", "Nearby Shops", availableShops.length, "Approved in Mati City")}
        </div>

        <section class="dash-section">
          <div class="dash-section-head"><div><span class="eyebrow">Picked for you</span><h2>Recommended for You</h2><p class="muted">Popular and available shops around Mati City.</p></div><a class="text-link" href="shops.html">View All ${icon("arrow", 14)}</a></div>
          ${recommended.length ? `<div class="shop-grid shop-grid-3">${recommended.map(shopCard).join("")}</div>` : '<div class="empty card">No approved shops yet. Check back soon.</div>'}
        </section>

        <section class="dash-section" id="bookmarks">
          <div class="dash-section-head"><div><span class="eyebrow">Saved for later</span><h2>My Bookmarks</h2></div><span class="badge">${bookmarks.length} saved</span></div>
          ${bookmarks.length ? `<div class="bookmark-grid">${bookmarks.map(bookmarkCard).join("")}</div>` : `<div class="empty card"><h3>No bookmarks yet</h3><p>Tap “Save Shop” on any listing to keep it here for later.</p><a class="btn btn-primary btn-sm" href="shops.html">Browse Shops ${icon("arrow", 14)}</a></div>`}
        </section>

        <section class="dash-section" id="reviews">
          <div class="dash-section-head"><div><span class="eyebrow">Your feedback</span><h2>My Reviews</h2></div><span class="badge">${customerReviews.length} written</span></div>
          ${customerReviews.length ? `<div class="review-grid">${customerReviews.map((review) => reviewCard(review, { showShop: true })).join("")}</div>` : `<div class="empty card"><h3>No reviews yet</h3><p>Visited a shop recently? Open its page and share your experience.</p><a class="btn btn-primary btn-sm" href="shops.html">Find a Shop ${icon("arrow", 14)}</a></div>`}
        </section>

        <section class="dash-section" id="requests">
          <div class="dash-section-head"><div><span class="eyebrow">Your appointments</span><h2>Home-Service Requests</h2><p class="muted">The shop must accept a request before the visit is confirmed.</p></div><a class="text-link" href="shops.html">Request a home visit ${icon("arrow", 14)}</a></div>
          <div class="request-list">${customerRequests.length ? customerRequests.map(customerRequestCard).join("") : '<div class="empty card"><h3>No requests yet</h3><p>Choose an approved shop that offers at-home appointments to get started.</p></div>'}</div>
        </section>

        <section class="dash-section" id="map">
          <div class="dash-section-head"><div><span class="eyebrow">Approved local businesses</span><h2>Shop Locations</h2><p class="muted">Browse registered shops on the map, then open a listing to see services and request a home visit.</p></div></div>
          ${mapShowcase({ shops: availableShops, mapId: "customer-map", title: "Shop Locations in Mati City", allHref: "shops.html", ctaLabel: "Browse all shops" })}
        </section>
      </div></div>
    </main>`);

    renderShopMap(this.root.querySelector("#customer-map"), availableShops);
  }
}
