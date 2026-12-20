import { api } from "./api.js";

export class Model {
  constructor() {
    this.state = {
      user: null, shops: [], shopsLoaded: false, shop: null, shopFilters: {},
      stats: null, pendingShops: [], adminShops: [], adminUsers: [], adminActivity: { shops: [], reviews: [], requests: [] },
      ownerShops: [], ownerReviews: [], customerRequests: [], ownerRequests: [],
      bookmarks: [], customerReviews: []
    };
    this.subscribers = [];
  }
  subscribe(callback) { this.subscribers.push(callback); }
  notify() { this.subscribers.forEach((callback) => callback(this.state)); }
  async loadMe() { const data = await api("/auth/me"); this.state.user = data.user; this.notify(); }
  async loadShops(filters = {}) {
    const activeFilters = Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== null && value !== ""
    );
    const query = new URLSearchParams(activeFilters).toString();
    const data = await api(`/shops${query ? `?${query}` : ""}`);
    this.state.shops = data.shops;
    this.state.shopsLoaded = true;
    this.state.shopFilters = { ...filters };
    this.notify();
  }
  async loadShop(id) { const data = await api(`/shops/${encodeURIComponent(id)}`); this.state.shop = data.shop; this.notify(); }
  async register(payload) { return api("/auth/register", { method: "POST", body: JSON.stringify(payload) }); }
  async login(payload) { const data = await api("/auth/login", { method: "POST", body: JSON.stringify(payload) }); this.state.user = data.user; this.notify(); return data; }
  async logout() { await api("/auth/logout", { method: "POST", body: "{}" }); this.state.user = null; this.notify(); }
  async saveShop(payload, id = null) {
    return api(id ? `/shops/${encodeURIComponent(id)}` : "/shops", { method: id ? "PUT" : "POST", body: JSON.stringify(payload) });
  }
  async deleteShop(id) {
    return api(`/shops/${encodeURIComponent(id)}`, { method: "DELETE" });
  }
  async updateShopAvailability(id, availableChairs) {
    return api(`/shops/${encodeURIComponent(id)}/availability`, { method: "PATCH", body: JSON.stringify({ availableChairs }) });
  }
  async loadOwnerShops() { const data = await api("/owner/shops"); this.state.ownerShops = data.shops; this.notify(); }
  async loadOwnerReviews() { const data = await api("/owner/reviews"); this.state.ownerReviews = data.reviews; this.notify(); }
  async loadCustomerRequests() {
    const data = await api("/customer/home-service-requests");
    this.state.customerRequests = data.requests;
    this.notify();
  }
  async loadOwnerRequests() {
    const data = await api("/owner/home-service-requests");
    this.state.ownerRequests = data.requests;
    this.notify();
  }
  async loadBookmarks() {
    const data = await api("/customer/bookmarks");
    this.state.bookmarks = data.shops;
    this.notify();
  }
  async loadCustomerReviews() {
    const data = await api("/customer/reviews");
    this.state.customerReviews = data.reviews;
    this.notify();
  }
  async setBookmark(id, bookmarked) {
    return api(`/shops/${encodeURIComponent(id)}/bookmark`, {
      method: bookmarked ? "POST" : "DELETE",
      ...(bookmarked ? { body: "{}" } : {})
    });
  }
  async removeBookmark(id) {
    await this.setBookmark(id, false);
    await this.loadBookmarks();
  }
  async createHomeServiceRequest(payload) {
    return api("/home-service-requests", { method: "POST", body: JSON.stringify(payload) });
  }
  async updateOwnerRequest(id, payload) {
    return api(`/owner/home-service-requests/${encodeURIComponent(id)}/status`, { method: "PATCH", body: JSON.stringify(payload) });
  }
  async cancelCustomerRequest(id) {
    return api(`/customer/home-service-requests/${encodeURIComponent(id)}/cancel`, { method: "PATCH", body: "{}" });
  }
  async loadAdmin() {
    const [stats, pending, shops, users, activity] = await Promise.all([
      api("/admin/stats"), api("/admin/shops/pending"), api("/admin/shops"), api("/admin/users"), api("/admin/activity")
    ]);
    this.state.stats = stats.stats;
    this.state.pendingShops = pending.shops;
    this.state.adminShops = shops.shops;
    this.state.adminUsers = users.users;
    this.state.adminActivity = activity.activity;
    this.notify();
  }
  async approveShop(id) { return api(`/admin/shops/${encodeURIComponent(id)}/approve`, { method: "PATCH", body: "{}" }); }
  async rejectShop(id, reason) { return api(`/admin/shops/${encodeURIComponent(id)}/reject`, { method: "PATCH", body: JSON.stringify({ reason }) }); }
  async approveOwner(id) { return api(`/admin/users/${encodeURIComponent(id)}/approve`, { method: "PATCH", body: "{}" }); }
  async rejectOwner(id) { return api(`/admin/users/${encodeURIComponent(id)}/reject`, { method: "PATCH", body: "{}" }); }
  async createReview(payload) { return api("/reviews", { method: "POST", body: JSON.stringify(payload) }); }
  async updateProfile(payload) {
    const data = await api("/users/me", { method: "PUT", body: JSON.stringify(payload) });
    this.state.user = data.user;
    this.notify();
  }
  async uploadShopImages(shopId, files) {
    const body = new FormData();
    for (const file of files) body.append("images", file);
    return api(`/shops/${encodeURIComponent(shopId)}/images`, { method: "POST", body });
  }
  async replaceShopImage(shopId, imageId, file) {
    const body = new FormData();
    body.append("image", file);
    return api(`/shops/${encodeURIComponent(shopId)}/images/${encodeURIComponent(imageId)}`, { method: "PUT", body });
  }
  async deleteShopImage(shopId, imageId) {
    return api(`/shops/${encodeURIComponent(shopId)}/images/${encodeURIComponent(imageId)}`, { method: "DELETE" });
  }
  async uploadProfileImage(file) {
    const body = new FormData();
    body.append("avatar", file);
    const data = await api("/users/me/avatar", { method: "POST", body });
    this.state.user = data.user;
    this.notify();
    return data;
  }
  async deleteProfileImage() {
    const data = await api("/users/me/avatar", { method: "DELETE" });
    this.state.user = data.user;
    this.notify();
    return data;
  }
}
