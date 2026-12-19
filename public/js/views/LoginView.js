import { View } from "./View.js";
import { icon } from "../icons.js";

export class LoginView extends View {
  render() {
    const requestedRole = new URLSearchParams(location.search).get("role") === "owner" ? "owner" : "customer";
    super.render(`<main class="auth-page auth-page-split">
      <section class="auth-story"><img class="auth-story-logo" src="images/mg-logo.png" alt="MG Barbershop &amp; Salon logo" width="168" height="112"><span class="eyebrow">Mati City · Davao Oriental</span><h2>Look sharp.<br>Feel like yourself.</h2><p>Find local barbershops and salons, check chair availability, and plan your visit.</p><a href="shops.html">Explore the shop map <span aria-hidden="true">→</span></a></section>
      <form id="login-form" class="card auth-card" novalidate>
        <span class="eyebrow">Welcome back</span><h1>Sign in</h1><p class="auth-intro">Sign in to manage your account and discover local shops.</p>
        <div class="field">
          <label for="login-role">Log in as</label>
          <select id="login-role" name="role" required autocomplete="off">
            <option value="customer" ${requestedRole === "customer" ? "selected" : ""}>Customer</option>
            <option value="owner" ${requestedRole === "owner" ? "selected" : ""}>Shop Owner</option>
          </select>
          <small class="field-hint">Shop Owner accounts need administrator approval before signing in.</small>
          <small class="field-error" data-error-for="role"></small>
        </div>
        <div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="username" required><small class="field-error" data-error-for="email"></small></div>
        <div class="field"><label for="password">Password</label><div class="password-row"><input id="password" name="password" type="password" autocomplete="current-password" required><button type="button" class="password-toggle" data-password-target="password" aria-label="Show password" aria-pressed="false" title="Show password">${icon("eye", 20)}</button></div><small class="field-error" data-error-for="password"></small></div>
        <div id="login-message" aria-live="polite"></div><button id="login-button" class="btn btn-primary auth-submit" type="submit">Sign in</button>
        <p class="auth-switch">New to Mati Groom & Glow? <a href="register.html"><strong>Create an account</strong></a></p>
      </form>
    </main>`);
  }
}
