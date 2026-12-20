import { View } from "./View.js";
import { icon } from "../icons.js";
import { escapeHtml, formatDate, formatPrice, initials, timeAgo } from "../logic.js";
import { categoryIcon, shopImage, statCard } from "./partials.js";

const STATUS_LABELS = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected"
};

function activityFeed(activity) {
  const events = [];
  for (const shop of activity.shops || []) {
    events.push({
      icon: "store", tone: "shop",
      title: "New shop registration",
      detail: `${shop.name} · ${shop.category}`,
      meta: shop.owner_name,
      at: shop.created_at
    });
  }
  for (const review of activity.reviews || []) {
    events.push({
      icon: "star", tone: "review",
      title: "New review submitted",
      detail: `${review.reviewer_name} rated ${review.shop_name} ${Number(review.rating)}★`,
      at: review.created_at
    });
  }
  for (const request of activity.requests || []) {
    events.push({
      icon: "calendar", tone: "request",
      title: "Home-service request",
      detail: `${request.customer_name} · ${request.service_name}`,
      meta: request.shop_name,
      at: request.created_at
    });
  }
  return events
    .filter((event) => event.at)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 8);
}

function accountApprovalKey(account) {
  if (account.role !== "owner") return "approved";
  return ["pending", "approved", "rejected"].includes(account.account_status) ? account.account_status : "pending";
}

function accountStatusLabel(account) {
  const key = accountApprovalKey(account);
  if (account.role !== "owner") return "Active";
  return key === "pending" ? "Pending approval" : key === "rejected" ? "Rejected" : "Approved";
}

function ownerApprovalActions(account) {
  const key = accountApprovalKey(account);
  if (account.role !== "owner" || key === "approved") return '<span class="muted">—</span>';
  const id = encodeURIComponent(account.id);
  const name = escapeHtml(account.name);
  return `<div class="table-actions">
    <button class="btn btn-primary btn-sm approve-owner" data-id="${id}" data-name="${name}" type="button">${icon("check", 13)} Approve</button>
    ${key === "pending" ? `<button class="btn btn-outline btn-sm reject-owner" data-id="${id}" data-name="${name}" type="button">${icon("x", 13)} Reject</button>` : ""}
  </div>`;
}

function mapLocationLink(shop) {
  return shop.latitude !== null && shop.latitude !== undefined &&
    shop.longitude !== null && shop.longitude !== undefined
    ? `<a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.latitude},${shop.longitude}`)}" target="_blank" rel="noopener noreferrer">Open location in Google Maps ${icon("arrow", 13)}</a>`
    : "Not provided";
}

function pendingShopCard(shop) {
  const id = encodeURIComponent(shop.id);
  const name = escapeHtml(shop.name);
  const images = Array.isArray(shop.images) ? shop.images.filter((image) => image?.image_path) : [];
  const services = Array.isArray(shop.services) ? shop.services : [];
  const thumbnail = `<img class="admin-review-thumb" src="${escapeHtml(shopImage(shop))}" alt="${name}">`;
  const thumbnailMarkup = shop.image_path
    ? `<a class="admin-review-thumb-link" href="${escapeHtml(shop.image_path)}" target="_blank" rel="noopener noreferrer" title="Open full photo">${thumbnail}</a>`
    : thumbnail;
  const servicesMarkup = services.length
    ? `<ul class="admin-review-services" aria-label="Services offered">${services.map((service) =>
        `<li>${escapeHtml(service.name)} · ${escapeHtml(formatPrice(service.price))}${service.duration_minutes ? ` · ${Number(service.duration_minutes)} min` : ""}</li>`
      ).join("")}</ul>`
    : '<p class="admin-review-services-empty muted">No services listed.</p>';
  const galleryMarkup = images.length > 1
    ? `<div class="admin-review-photos" aria-label="${name} photos">${images.map((image, index) =>
        `<a href="${escapeHtml(image.image_path)}" target="_blank" rel="noopener noreferrer" title="Open photo ${index + 1}"><img src="${escapeHtml(image.image_path)}" alt="${name} photo ${index + 1}"></a>`
      ).join("")}</div>`
    : "";

  return `<article class="card admin-review-card">
    <div class="admin-review-main">
      ${thumbnailMarkup}
      <div class="admin-review-body">
        <div class="shop-meta"><span class="badge">${categoryIcon(shop.category, 13)} ${escapeHtml(shop.category)}</span><small>Submitted ${escapeHtml(formatDate(shop.created_at))}</small></div>
        <h3>${name}</h3>
        <p>${escapeHtml(shop.description)}</p>
        <div class="admin-review-details">
          <span><strong>Owner</strong>${escapeHtml(shop.owner_name)} · ${escapeHtml(shop.owner_email)}</span>
          <span><strong>Location</strong>${escapeHtml(shop.address)}${shop.barangay ? ` · ${escapeHtml(shop.barangay)}` : ""}</span>
          <span><strong>Hours</strong>${escapeHtml(shop.opening_hours || "Not listed")}</span>
          <span><strong>Chairs</strong>${shop.available_chairs === null || shop.available_chairs === undefined ? "Not reported" : `${Number(shop.available_chairs)} of ${Number(shop.total_chairs) || 0} currently available`}</span>
          <span><strong>Map location</strong>${mapLocationLink(shop)}</span>
          <span><strong>Home service</strong>${Number(shop.home_service_available) === 1 ? `Available · ${escapeHtml(shop.home_service_area || "Area not listed")} · ${escapeHtml(String(Number(shop.home_service_fee) || 0))} PHP travel fee` : "Not offered"}</span>
        </div>
        <div class="admin-review-extras">
          <strong class="admin-review-extras-title">Services offered (${services.length})</strong>
          ${servicesMarkup}
          ${galleryMarkup ? `<strong class="admin-review-extras-title">Shop photos (${images.length})</strong>${galleryMarkup}` : ""}
        </div>
      </div>
    </div>
    <div class="admin-review-actions">
      <button class="btn btn-primary approve-shop" data-id="${id}" type="button">${icon("check", 15)} Approve listing</button>
      <details class="reject-details">
        <summary class="btn btn-outline">${icon("x", 15)} Reject</summary>
        <form class="reject-shop-form" data-id="${id}" novalidate>
          <label for="reject-reason-${id}">Reason for rejection</label>
          <textarea id="reject-reason-${id}" name="reason" rows="2" maxlength="1000" placeholder="Tell the owner what needs to be fixed" required></textarea>
          <small class="reject-feedback" aria-live="polite"></small>
          <div class="reject-form-actions">
            <button class="btn btn-primary btn-sm" type="submit">${icon("x", 13)} Confirm rejection</button>
            <button class="btn btn-outline btn-sm reject-cancel" type="button">Cancel</button>
          </div>
        </form>
      </details>
    </div>
  </article>`;
}

export class AdminView extends View {
  render(state) {
    const stats = state.stats || {};
    const pending = state.pendingShops || [];
    const allShops = state.adminShops || [];
    const users = state.adminUsers || [];
    const user = state.user || {};
    const events = activityFeed(state.adminActivity || {});
    const pendingCount = Number(stats.pending) || pending.length;
    const pendingOwners = Number(stats.pendingOwners) || users.filter((account) => account.role === "owner" && accountApprovalKey(account) === "pending").length;
    const displayUsers = [...users].sort((a, b) => {
      const aPending = a.role === "owner" && accountApprovalKey(a) === "pending" ? 0 : 1;
      const bPending = b.role === "owner" && accountApprovalKey(b) === "pending" ? 0 : 1;
      return aPending - bPending;
    });

    super.render(`<main class="dashboard-shell">
      <aside class="sidebar">
        <a class="sidebar-brand" href="index.html"><img class="sidebar-logo" src="images/mg-logo.png" alt="MG Barbershop &amp; Salon logo" width="200" height="133"></a>
        <div class="sidebar-profile">
          ${user.profile_image
            ? `<img class="sidebar-avatar sidebar-avatar-img" src="${escapeHtml(user.profile_image)}" alt="${escapeHtml(user.name || "Administrator")} profile picture">`
            : `<span class="sidebar-avatar" aria-hidden="true">${escapeHtml(initials(user.name || "Admin", "AD"))}</span>`}
          <div class="sidebar-user"><strong>${escapeHtml(user.name || "Administrator")}</strong><small>Administrator</small></div>
        </div>
        <nav class="sidebar-nav" aria-label="Admin navigation">
          <a href="#overview" class="is-active">${icon("dashboard", 17)} <span>Dashboard</span></a>
          <a href="#pending">${icon("shield", 17)} <span>Pending Shops</span>${pending.length ? `<em>${pending.length}</em>` : ""}</a>
          <a href="#listings">${icon("store", 17)} <span>All Listings</span>${allShops.length ? `<em>${allShops.length}</em>` : ""}</a>
          <a href="#users">${icon("users", 17)} <span>Manage Users</span>${pendingOwners ? `<em>${pendingOwners}</em>` : ""}</a>
          <a href="shops.html">${icon("store", 17)} <span>Public Directory</span></a>
        </nav>
        <div class="sidebar-footer">
          <a href="profile.html">${icon("settings", 17)} <span>Settings</span></a>
          <button type="button" class="sidebar-logout">${icon("logout", 17)} <span>Logout</span></button>
        </div>
      </aside>

      <div class="dashboard-main"><div class="dashboard-content">
        <div class="dashboard-heading" id="overview">
          <div><span class="eyebrow">Admin Dashboard</span><h1>Admin Dashboard</h1><p class="muted">Manage the whole system.</p></div>
          <a class="btn btn-outline" href="shops.html">${icon("eye", 16)} View Public Directory</a>
        </div>

        <div class="stat-row">
          ${statCard("store", "Total Shops", Number(stats.shops) || 0, `${Number(stats.approved) || 0} approved · ${Number(stats.pending) || 0} pending · ${Number(stats.rejected) || 0} rejected`)}
          ${statCard("users", "Total Users", Number(stats.users) || 0, "Customers, owners & admins")}
          ${statCard("shield", "Pending Approvals", pendingCount, "Listings waiting for review")}
          ${statCard("message", "Total Reviews", Number(stats.reviews) || 0, "Submitted by customers")}
        </div>

        <div class="dash-two-col">
          <section class="card dash-panel approvals-panel">
            <div class="approvals-head">
              <span class="approvals-icon">${icon("shield", 26)}</span>
              <div><span class="eyebrow">Needs attention</span><h2>Pending Approvals</h2></div>
            </div>
            <div class="approvals-number">${pendingCount}</div>
            <p class="muted">${pendingCount ? "shop listings are waiting for administrator review before they appear in the public directory." : "All caught up — there are no shop listings waiting for review."}</p>
            ${pendingOwners ? `<a class="approval-owner-link" href="#users">${icon("users", 15)} ${pendingOwners} Shop Owner ${pendingOwners === 1 ? "account" : "accounts"} awaiting approval</a>` : ""}
            <a class="btn btn-primary" href="#pending">${icon("eye", 16)} View Pending Shops</a>
          </section>

          <section class="card dash-panel">
            <div class="dash-section-head"><div><span class="eyebrow">Live updates</span><h2>Recent Activities</h2></div></div>
            ${events.length ? `<ul class="activity-list">${events.map((event) => `<li class="activity-item">
              <span class="activity-icon tone-${escapeHtml(event.tone)}">${icon(event.icon, 16)}</span>
              <div class="activity-copy"><strong>${escapeHtml(event.title)}</strong><span>${escapeHtml(event.detail)}${event.meta ? ` · ${escapeHtml(event.meta)}` : ""}</span></div>
              <time datetime="${escapeHtml(event.at)}">${escapeHtml(timeAgo(event.at))}</time>
            </li>`).join("")}</ul>` : '<div class="empty">No recent activity yet.</div>'}
            <div class="activity-foot">
              <span>${icon("home", 14)} Home-service requests: <strong>${Number(stats.homeServiceRequests) || 0}</strong></span>
              <span>${icon("clock", 14)} Awaiting owner response: <strong>${Number(stats.pendingHomeServiceRequests) || 0}</strong></span>
            </div>
          </section>
        </div>

        <section class="dash-section" id="pending">
          <div class="dash-section-head">
            <div><span class="eyebrow">Listing moderation</span><h2>Pending Submissions</h2><p class="muted">Review each shop's details, services, and photos before approving or rejecting it with a reason.</p></div>
            <span class="badge">${pending.length} to review</span>
          </div>
          <div class="admin-review-list">
            ${pending.length ? pending.map(pendingShopCard).join("") : `<div class="empty card"><span class="empty-icon">${icon("check", 26)}</span><h3>All caught up</h3><p>There are no pending submissions to review right now.</p></div>`}
          </div>
        </section>

        <section class="dash-section" id="listings">
          <div class="dash-section-head">
            <div><span class="eyebrow">Platform records</span><h2>All Shop Listings</h2><p class="muted">View every submitted listing with its owner, current status, and review outcome.</p></div>
            <span class="badge">${allShops.length} ${allShops.length === 1 ? "listing" : "listings"}</span>
          </div>
          <div class="card table-card"><div class="table-wrap"><table>
            <thead><tr><th>Shop</th><th>Owner</th><th>Type</th><th>Status</th><th>Services</th><th>Photos</th><th>Chairs</th><th>Home service</th><th>Submitted</th></tr></thead>
            <tbody>${allShops.length ? allShops.map((shop) => {
              const statusKey = ["pending", "approved", "rejected"].includes(shop.status) ? shop.status : "pending";
              return `<tr>
                <td><div class="table-shop"><img src="${escapeHtml(shopImage(shop))}" alt=""><div><strong>${escapeHtml(shop.name)}</strong><small>${escapeHtml(shop.barangay || shop.address || "Mati City")}</small></div></div></td>
                <td><div><strong>${escapeHtml(shop.owner_name)}</strong><small class="listing-subdetail">${escapeHtml(shop.owner_email)}</small></div></td>
                <td>${escapeHtml(shop.category)}</td>
                <td><span class="status-pill status-${statusKey}">${escapeHtml(STATUS_LABELS[statusKey] || statusKey)}</span>${shop.rejection_reason ? `<small class="rejection-note listing-subdetail">Reason: ${escapeHtml(shop.rejection_reason)}</small>` : ""}</td>
                <td>${Number(shop.service_count ?? shop.services?.length ?? 0)}</td>
                <td>${Number(shop.image_count ?? shop.images?.length ?? 0)}</td>
                <td>${Number(shop.available_chairs) || 0} / ${Number(shop.total_chairs) || 0}</td>
                <td>${Number(shop.home_service_available) === 1 ? "Offered" : "Not offered"}</td>
                <td>${escapeHtml(formatDate(shop.created_at))}</td>
              </tr>`;
            }).join("") : '<tr><td colspan="9" class="muted">No shop listings have been submitted yet.</td></tr>'}</tbody>
          </table></div></div>
        </section>

        <section class="dash-section" id="users">
          <div class="dash-section-head">
            <div><span class="eyebrow">Accounts</span><h2>Manage Users</h2><p class="muted">Overview of registered customer, shop owner, and administrator accounts.</p></div>
            <span class="badge">${users.length} ${users.length === 1 ? "user" : "users"}${pendingOwners ? ` · ${pendingOwners} pending owner${pendingOwners === 1 ? "" : "s"}` : ""}</span>
          </div>
          <div class="card table-card"><div class="table-wrap"><table>
            <thead><tr><th>User</th><th>Role</th><th>Account status</th><th>Phone</th><th>Joined</th><th>Action</th></tr></thead>
            <tbody>${displayUsers.length ? displayUsers.map((account) => {
              const statusKey = accountApprovalKey(account);
              return `<tr>
              <td><div class="table-user"><span class="table-avatar" aria-hidden="true">${escapeHtml(initials(account.name, "U"))}</span><div><strong>${escapeHtml(account.name)}</strong><small>${escapeHtml(account.email)}</small></div></div></td>
              <td><span class="role-pill role-${escapeHtml(account.role)}">${escapeHtml(account.role === "owner" ? "Shop Owner" : account.role === "admin" ? "Administrator" : "Customer")}</span></td>
              <td><span class="status-pill status-${statusKey}">${escapeHtml(accountStatusLabel(account))}</span></td>
              <td>${escapeHtml(account.phone || "—")}</td>
              <td>${escapeHtml(formatDate(account.created_at))}</td>
              <td>${ownerApprovalActions(account)}</td>
            </tr>`;
            }).join("") : '<tr><td colspan="6" class="muted">No registered users found.</td></tr>'}</tbody>
          </table></div></div>
        </section>
      </div></div>
    </main>`);
  }
}
