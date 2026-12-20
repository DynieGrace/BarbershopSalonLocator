import { Model } from "./model.js";
import { Controller } from "./controller.js";
import { HomeView } from "./views/HomeView.js";
import { ShopView } from "./views/ShopView.js";
import { ShopDetailsView } from "./views/ShopDetailsView.js";
import { ShopFormView } from "./views/ShopFormView.js";
import { LoginView } from "./views/LoginView.js";
import { RegisterView } from "./views/RegisterView.js";
import { DashboardView } from "./views/DashboardView.js";
import { AdminView } from "./views/AdminView.js";
import { ProfileView } from "./views/ProfileView.js";
import { ShopPhotoManager } from "./photoManager.js";
import { ProfilePhotoManager } from "./profilePhotoManager.js";
import { icon } from "./icons.js";
import { clearFieldErrorForControl, clearFieldErrors, setFormMessage as showFeedback, showFieldErrors } from "./formFeedback.js";

const model = new Model();
const controller = new Controller(model);
const page = document.body.dataset.page;
const app = document.querySelector("#app");
const destinations = { customer: "customer-dashboard.html", owner: "owner-dashboard.html", admin: "admin-dashboard.html" };

function nav() {
  const header = document.createElement("header");
  header.id = "top";
  const activeKey = ["home"].includes(page) ? "home" : ["shops", "details"].includes(page) ? "shops" : "";
  header.innerHTML = `<nav class="navbar" aria-label="Main navigation"><div class="container nav-inner">
    <a class="brand" href="index.html"><img class="brand-logo" src="images/mg-logo.png" alt="MG Barbershop &amp; Salon logo" width="78" height="52"><span class="brand-name">Mati <em>Groom &amp; Glow</em></span></a>
    <button class="nav-toggle" type="button" aria-label="Toggle navigation" aria-controls="main-navigation" aria-expanded="false">${icon("menu", 22)}</button>
    <div class="nav-menu" id="main-navigation">
      <div class="nav-links">
        <a href="index.html" data-nav="home"${activeKey === "home" ? ' class="is-active" aria-current="page"' : ""}>Home</a>
        <a href="shops.html" data-nav="shops"${activeKey === "shops" ? ' class="is-active" aria-current="page"' : ""}>Find Shops</a>
        <a href="index.html#about" data-nav="about">About</a>
        <a href="index.html#contact" data-nav="contact">Contact</a>
      </div>
      <div class="nav-auth">
        <a class="nav-pill" id="login-link" href="login.html">Login / Register</a>
        <a class="nav-pill nav-pill-solid" id="dashboard-link" href="login.html" hidden>Dashboard</a>
        <button class="nav-logout" id="logout-button" type="button" hidden>${icon("logout", 15)} Logout</button>
      </div>
    </div>
  </div></nav>`;
  document.body.prepend(header);
  const toggle = header.querySelector(".nav-toggle");
  const menu = header.querySelector(".nav-menu");
  toggle.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    menu.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }));
  header.querySelector("#logout-button").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await model.logout();
      location.href = "index.html";
    } catch (error) {
      window.alert(`Unable to sign out: ${error.message}`);
      button.disabled = false;
    }
  });
}

function footer() {
  const footer = document.createElement("footer");
  footer.className = "footer";
  footer.innerHTML = `<div class="container footer-container"><div class="footer-grid">
    <section class="footer-about">
      <a class="footer-brand" href="index.html"><img class="brand-logo footer-logo" src="images/mg-logo.png" alt="MG Barbershop &amp; Salon logo" width="90" height="60"><span class="brand-name">Mati <em>Groom &amp; Glow</em></span></a>
      <p>Find a barber or salon that fits your day. Explore trusted local services and current chair availability around Mati City.</p>
      <div class="footer-location">${icon("pin", 15)} Mati City, Davao Oriental</div>
    </section>
    <nav class="footer-column" aria-label="Explore"><h2>Explore</h2><a href="index.html">Home</a><a href="shops.html">Find Shops</a><a href="shops.html?category=Barbershop">Barbershops</a><a href="shops.html?category=Salon">Salons</a><a href="index.html#about">About</a></nav>
    <nav class="footer-column" aria-label="For shop owners"><h2>For Shop Owners</h2><a href="register.html?role=owner">List your business</a><a href="owner-dashboard.html">Owner dashboard</a><a href="add-shop.html">Add a shop</a><a href="login.html">Owner sign in</a></nav>
    <nav class="footer-column" aria-label="Your account"><h2>Your Account</h2><a href="register.html">Create account</a><a href="login.html">Sign in</a><a href="customer-dashboard.html">Customer dashboard</a><a href="index.html#contact">Contact &amp; support</a></nav>
  </div>
  <div class="footer-bottom"><span>© ${new Date().getFullYear()} Mati Groom &amp; Glow</span><span>Local listings are reviewed before appearing in the directory.</span><a href="#top" class="footer-top">Back to top ↑</a></div></div>`;
  document.body.append(footer);
}

function bindPasswordToggles(view) {
  view.addHandler("click", ".password-toggle", (event, button) => {
    const input = view.root.querySelector(`#${button.dataset.passwordTarget}`);
    if (!input) throw new Error("The password field could not be found.");
    const showPassword = input.type === "password";
    input.type = showPassword ? "text" : "password";
    button.innerHTML = icon(showPassword ? "eyeOff" : "eye", 20);
    button.setAttribute("aria-label", `${showPassword ? "Hide" : "Show"} password`);
    button.setAttribute("title", `${showPassword ? "Hide" : "Show"} password`);
    button.setAttribute("aria-pressed", String(showPassword));
  });
}

function showFormError(form, feedback, error) {
  showFieldErrors(form, error?.fieldErrors);
  showFeedback(feedback, error?.message || "Please review the form and try again.", "error");
}

function scrollToLocationHash(behavior = "auto") {
  if (!location.hash) return;
  let id;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch (error) {
    id = location.hash.slice(1);
  }
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  if (behavior === "smooth") {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const root = document.documentElement;
  const previousBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  target.scrollIntoView({ behavior: "auto", block: "start" });
  root.style.scrollBehavior = previousBehavior;
}

window.addEventListener("hashchange", () => scrollToLocationHash("smooth"));

nav();
footer();

document.addEventListener("input", (event) => clearFieldErrorForControl(event.target));
document.addEventListener("change", (event) => clearFieldErrorForControl(event.target));

document.addEventListener("click", async (event) => {
  const button = event.target.closest(".sidebar-logout");
  if (!button) return;
  button.disabled = true;
  try {
    await model.logout();
    location.href = "index.html";
  } catch (error) {
    window.alert(`Unable to sign out: ${error.message}`);
    button.disabled = false;
  }
});

async function start() {
  await controller.loadMe().catch((error) => {
    console.error("Could not retrieve the current account session.", error);
  });
  const dashboardLink = document.querySelector("#dashboard-link");
  const loginLink = document.querySelector("#login-link");
  const logoutButton = document.querySelector("#logout-button");
  if (model.state.user) {
    const role = model.state.user.role;
    dashboardLink.textContent = "Dashboard";
    dashboardLink.href = destinations[role];
    dashboardLink.hidden = false;
    loginLink.hidden = true;
    logoutButton.hidden = false;
    if (page === "login" && destinations[role]) {
      location.replace(destinations[role]);
      return;
    }
  }

  if (page === "home") {
    const view = new HomeView(app);
    model.subscribe((state) => view.render(state));
    view.render(model.state);
    scrollToLocationHash("auto");
    try { await model.loadShops(); }
    catch (error) { view.renderError(`Unable to load local shops: ${error.message}`); }
    finally { scrollToLocationHash("auto"); }
    view.addHandler("submit", "#home-search", (event) => {
      event.preventDefault();
      const search = new FormData(event.target).get("search") || "";
      location.href = `shops.html?search=${encodeURIComponent(search)}`;
    });
  } else if (page === "shops") {
    const view = new ShopView(app);
    model.subscribe((state) => view.render(state));
    const params = new URLSearchParams(location.search);
    const filters = {
      search: params.get("search") || "",
      category: params.get("category") || "",
      sort: params.get("sort") || "newest",
      availableOnly: params.get("availableOnly") || ""
    };
    model.state.shopFilters = filters;
    view.render(model.state);
    try { await model.loadShops(filters); }
    catch (error) { view.renderError(`Unable to load local shops: ${error.message}`); }
    const applyShopFilters = () => model.loadShops({
      search: document.querySelector("#shop-search")?.value.trim() || "",
      category: document.querySelector("#category-filter")?.value || "",
      sort: document.querySelector("#shop-sort")?.value || "newest",
      availableOnly: document.querySelector("#available-only")?.checked ? "1" : ""
    }).catch((error) => { document.querySelector("#shop-results")?.insertAdjacentHTML("afterbegin", `<div class="alert alert-error">${error.message}</div>`); });
    view.addHandler("submit", "#shop-search-form", (event) => { event.preventDefault(); applyShopFilters(); });
    view.addHandler("change", "#category-filter", applyShopFilters);
    view.addHandler("change", "#shop-sort", applyShopFilters);
    view.addHandler("change", "#available-only", applyShopFilters);
    view.addHandler("click", ".category-pill", (event, button) => {
      const select = document.querySelector("#category-filter");
      if (select) select.value = button.dataset.category || "";
      applyShopFilters();
    });
  } else if (page === "details") {
    const view = new ShopDetailsView(app);
    model.subscribe((state) => view.render(state));
    const id = new URLSearchParams(location.search).get("id");
    view.render(model.state);
    try { await model.loadShop(id); }
    catch (error) { view.renderError(`Unable to load shop details: ${error.message}`); }
    view.addHandler("click", ".gallery-thumb", (event, button) => {
      const mainImage = document.querySelector("#gallery-main");
      if (!mainImage) return;
      mainImage.src = button.dataset.image;
      button.closest(".gallery-thumbs")?.querySelectorAll(".gallery-thumb").forEach((thumb) => thumb.classList.toggle("is-active", thumb === button));
    });
    view.addHandler("click", ".bookmark-button", async (event, button) => {
      const shopId = button.dataset.id;
      const shouldSave = button.dataset.saved !== "1";
      button.disabled = true;
      try {
        await controller.toggleBookmark(shopId, shouldSave);
      } catch (error) {
        window.alert(error.message);
        button.disabled = false;
      }
    });
    view.addHandler("submit", "#review-form", async (event) => {
      event.preventDefault();
      const form = event.target;
      const button = form.querySelector('button[type="submit"]');
      clearFieldErrors(form);
      if (button) button.disabled = true;
      try {
        await controller.submitReview(id, form);
        await model.loadShop(id);
        showFeedback(document.querySelector("#review-message"), "Thanks! Your review has been posted.", "success");
      } catch (error) {
        showFormError(form, document.querySelector("#review-message"), error);
        if (button) button.disabled = false;
      }
    });
    view.addHandler("submit", "#home-service-form", async (event) => {
      event.preventDefault();
      const form = event.target;
      const button = form.querySelector('button[type="submit"]');
      clearFieldErrors(form);
      if (button) button.disabled = true;
      try {
        await controller.requestHomeService(id, form);
        showFeedback(document.querySelector("#home-service-message"), "Request sent. Check your dashboard for the shop’s response.", "success");
        clearFieldErrors(form);
        form.reset();
      } catch (error) {
        showFormError(form, document.querySelector("#home-service-message"), error);
      } finally {
        if (button) button.disabled = false;
      }
    });
  } else if (page === "login") {
    const view = new LoginView(app);
    view.render();
    bindPasswordToggles(view);
    view.addHandler("submit", "#login-form", async (event) => {
      event.preventDefault();
      const form = event.target;
      const button = document.querySelector("#login-button");
      clearFieldErrors(form);
      button.disabled = true; button.textContent = "Signing in...";
      try {
        await controller.login(form);
        location.href = destinations[model.state.user.role];
      } catch (error) {
        showFormError(form, document.querySelector("#login-message"), error);
        button.disabled = false;
        button.textContent = "Sign in";
      }
    });
  } else if (page === "register") {
    const view = new RegisterView(app);
    view.render();
    bindPasswordToggles(view);
    view.addHandler("submit", "#register-form", async (event) => {
      event.preventDefault();
      const form = event.target;
      const button = document.querySelector("#register-button");
      clearFieldErrors(form);
      button.disabled = true;
      const role = form.elements.role?.value || "customer";
      try {
        const result = await controller.register(form);
        showFeedback(document.querySelector("#register-message"), result?.message || "Account created. You can now sign in.", "success");
        button.textContent = "Account created";
        setTimeout(() => { location.href = role === "owner" ? "login.html?role=owner" : "login.html"; }, 1400);
      } catch (error) {
        showFormError(form, document.querySelector("#register-message"), error);
        button.disabled = false;
      }
    });
  } else if (page === "add-shop" || page === "edit-shop") {
    if (!model.state.user || model.state.user.role !== "owner") {
      location.href = model.state.user ? destinations[model.state.user.role] : "login.html";
      return;
    }
    let existingShop = null;
    if (page === "edit-shop") {
      const id = new URLSearchParams(location.search).get("id");
      await model.loadOwnerShops();
      existingShop = model.state.ownerShops.find((shop) => String(shop.id) === String(id));
      if (!existingShop) { location.href = "owner-dashboard.html"; return; }
    }
    const view = new ShopFormView(app);
    view.render(existingShop);
    const photoManager = new ShopPhotoManager(view.root.querySelector("#shop-photo-manager"), {
      shopId: existingShop?.id ?? null,
      images: existingShop?.images || [],
      controller
    });
    photoManager.mount();
    if (page === "edit-shop") {
      const params = new URLSearchParams(location.search);
      if (params.get("created") === "1") {
        showFeedback(
          document.querySelector("#form-message"),
          params.get("photoError")
            ? `Listing saved, but the selected photos could not be uploaded: ${params.get("photoError")}`
            : "Listing saved. You can now upload and manage your shop photos below.",
          params.get("photoError") ? "error" : "success"
        );
      }
      if (location.hash === "#shop-photos") {
        requestAnimationFrame(() => document.querySelector("#shop-photos")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    }
    view.addHandler("submit", "#shop-form", async (event) => {
      event.preventDefault();
      const form = event.target;
      const button = form.querySelector('button[type="submit"]');
      const id = page === "edit-shop" ? new URLSearchParams(location.search).get("id") : null;
      const pendingFiles = photoManager.getPendingFiles();
      clearFieldErrors(form);
      if (button) button.disabled = true;
      try {
        const result = await controller.saveShop(form, id);
        if (!id) {
          let uploadError = "";
          if (pendingFiles.length && result?.id) {
            try {
              await controller.uploadShopImages(result.id, pendingFiles);
            } catch (error) {
              uploadError = error.message;
            }
          }
          const query = new URLSearchParams({ id: String(result.id), created: "1" });
          if (uploadError) query.set("photoError", uploadError);
          location.href = `edit-shop.html?${query.toString()}#shop-photos`;
          return;
        }
        showFeedback(
          document.querySelector("#form-message"),
          "Your listing has been saved and sent for administrator review. Your shop photos were not changed.",
          "success"
        );
      } catch (error) {
        showFormError(form, document.querySelector("#form-message"), error);
      } finally {
        if (button) button.disabled = false;
      }
    });
  } else if (page === "owner" || page === "customer") {
    if (!model.state.user) { location.href = "login.html"; return; }
    const expectedPage = model.state.user.role === "owner" ? "owner" : model.state.user.role === "customer" ? "customer" : "admin";
    if (page !== expectedPage) { location.href = destinations[model.state.user.role]; return; }
    const dashboardLoads = page === "owner"
      ? [
          { label: "business listings", promise: model.loadOwnerShops() },
          { label: "customer reviews", promise: model.loadOwnerReviews() },
          { label: "home-service requests", promise: model.loadOwnerRequests() }
        ]
      : [
          { label: "approved shops", promise: model.loadShops() },
          { label: "your bookmarks", promise: model.loadBookmarks() },
          { label: "your reviews", promise: model.loadCustomerReviews() },
          { label: "home-service requests", promise: model.loadCustomerRequests() }
        ];
    const loadResults = await Promise.allSettled(dashboardLoads.map((item) => item.promise));
    const view = new DashboardView(app);
    model.subscribe((state) => view.render(state));
    view.render(model.state);
    loadResults.forEach((result, index) => {
      if (result.status === "rejected") {
        view.renderError(`Unable to load ${dashboardLoads[index].label}: ${result.reason.message}`);
      }
    });
    if (page === "owner") {
      view.addHandler("submit", ".availability-form", async (event, target) => {
        event.preventDefault();
        const message = target.querySelector(".availability-message");
        if (message) {
          message.textContent = "";
          message.classList.remove("is-error", "is-success");
        }
        try {
          await controller.updateShopAvailability(target.dataset.id, target);
          await model.loadOwnerShops();
          const currentMessage = document.querySelector(`#availability-message-${target.dataset.id}`);
          if (currentMessage) {
            currentMessage.textContent = "Saved";
            currentMessage.classList.remove("is-error");
            currentMessage.classList.add("is-success");
          }
        } catch (error) {
          if (message) {
            message.textContent = error.message;
            message.classList.remove("is-success");
            message.classList.add("is-error");
          }
        }
      });
      view.addHandler("click", ".request-action", async (event, target) => {
        const form = target.closest(".request-response-form");
        const feedback = form.querySelector(".request-feedback");
        const buttons = form.querySelectorAll(".request-action");
        buttons.forEach((button) => { button.disabled = true; });
        try {
          await controller.updateHomeServiceRequest(form.dataset.id, target.dataset.status, form);
          await model.loadOwnerRequests();
        } catch (error) {
          feedback.textContent = error.message;
          feedback.classList.remove("is-success");
          feedback.classList.add("is-error");
          buttons.forEach((button) => { button.disabled = false; });
        }
      });
      view.addHandler("click", ".delete-shop", async (event, target) => {
        const name = target.dataset.name || "this shop";
        if (!window.confirm(`Delete "${name}"? This also removes its services, reviews, and home-service requests.`)) return;
        target.disabled = true;
        try {
          await controller.deleteShop(target.dataset.id);
        } catch (error) {
          window.alert(error.message);
          target.disabled = false;
        }
      });
    }
    if (page === "customer") {
      view.addHandler("click", ".cancel-request", async (event, target) => {
        const card = target.closest(".appointment-card");
        const feedback = card.querySelector(".request-feedback");
        target.disabled = true;
        try {
          await controller.cancelHomeServiceRequest(target.dataset.id);
          await model.loadCustomerRequests();
        } catch (error) {
          feedback.textContent = error.message;
          feedback.classList.add("is-error");
          target.disabled = false;
        }
      });
      view.addHandler("click", ".remove-bookmark", async (event, target) => {
        target.disabled = true;
        try {
          await controller.removeBookmark(target.dataset.id);
        } catch (error) {
          window.alert(error.message);
          target.disabled = false;
        }
      });
    }
  } else if (page === "admin") {
    if (!model.state.user || model.state.user.role !== "admin") {
      location.href = model.state.user ? destinations[model.state.user.role] : "login.html";
      return;
    }
    await model.loadAdmin();
    const view = new AdminView(app);
    model.subscribe((state) => view.render(state));
    view.render(model.state);
    view.addHandler("click", ".approve-shop", async (event, target) => {
      target.disabled = true;
      try { await controller.approveShop(target.dataset.id); }
      catch (error) { window.alert(error.message); target.disabled = false; }
    });
    view.addHandler("click", ".reject-cancel", (event, target) => {
      event.preventDefault();
      const details = target.closest(".reject-details");
      if (details) details.open = false;
    });
    view.addHandler("submit", ".reject-shop-form", async (event, form) => {
      event.preventDefault();
      const reasonField = form.querySelector('textarea[name="reason"]');
      const feedback = form.querySelector(".reject-feedback");
      const reason = reasonField?.value.trim() || "";
      if (feedback) {
        feedback.textContent = "";
        feedback.classList.remove("is-error");
      }
      if (!reason) {
        if (feedback) {
          feedback.textContent = "Please enter a reason for rejection.";
          feedback.classList.add("is-error");
        }
        reasonField?.focus();
        return;
      }
      const submitButton = form.querySelector('button[type="submit"]');
      if (submitButton) submitButton.disabled = true;
      try {
        await controller.rejectShop(form.dataset.id, reason);
      } catch (error) {
        if (feedback) {
          feedback.textContent = error.message;
          feedback.classList.add("is-error");
        } else {
          window.alert(error.message);
        }
        if (submitButton) submitButton.disabled = false;
      }
    });
    view.addHandler("click", ".approve-owner", async (event, target) => {
      target.disabled = true;
      try { await controller.approveOwner(target.dataset.id); }
      catch (error) { window.alert(error.message); target.disabled = false; }
    });
    view.addHandler("click", ".reject-owner", async (event, target) => {
      const name = target.dataset.name || "this Shop Owner";
      if (!window.confirm(`Reject the Shop Owner account "${name}"? They will not be able to sign in until approved.`)) return;
      target.disabled = true;
      try { await controller.rejectOwner(target.dataset.id); }
      catch (error) { window.alert(error.message); target.disabled = false; }
    });
  } else if (page === "profile") {
    if (!model.state.user) { location.href = "login.html"; return; }
    const view = new ProfileView(app);
    view.render(model.state.user);
    let photoManager;
    const mountPhotoManager = () => {
      if (photoManager) photoManager.destroy();
      const managerRoot = view.root.querySelector("#profile-photo-manager");
      photoManager = new ProfilePhotoManager(managerRoot, { controller, user: model.state.user });
      photoManager.mount();
    };
    mountPhotoManager();
    view.addHandler("submit", "#profile-form", async (event) => {
      event.preventDefault();
      const form = event.target;
      const button = form.querySelector('button[type="submit"]');
      clearFieldErrors(form);
      button.disabled = true;
      try {
        await controller.updateProfile(form);
        view.render(model.state.user);
        mountPhotoManager();
        showFeedback(document.querySelector("#profile-message"), "Your profile has been updated.", "success");
      } catch (error) {
        showFormError(form, document.querySelector("#profile-message"), error);
      } finally {
        const currentButton = document.querySelector("#profile-form button[type=\"submit\"]");
        if (currentButton) currentButton.disabled = false;
      }
    });
  }
}

start();
