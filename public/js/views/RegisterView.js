import { View } from "./View.js";
import { icon } from "../icons.js";

export class RegisterView extends View {
  render() {
    const defaultRole = new URLSearchParams(location.search).get("role") === "owner" ? "owner" : "customer";
    super.render(`<main class="auth-page auth-page-split">
      <section class="auth-story"><img class="auth-story-logo" src="images/mg-logo.png" alt="MG Barbershop &amp; Salon logo" width="168" height="112"><span class="eyebrow">Good grooming, close to home</span><h2>Find your place<br>in Mati.</h2><p>Create an account to find nearby services, or join as an owner and put your business on the map.</p><a href="shops.html">Browse local shops <span aria-hidden="true">→</span></a></section>
      <form id="register-form" class="card auth-card" novalidate>
        <span class="eyebrow">Join the local directory</span><h1>Create an account</h1><p class="auth-intro">Choose the account type that fits how you’ll use Mati Groom & Glow.</p>
        <div class="field"><label for="name">Full name</label><input id="name" name="name" autocomplete="name" maxlength="120" required><small class="field-error" data-error-for="name"></small></div>
        <div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="email" required><small class="field-error" data-error-for="email"></small></div>
        <div class="field"><label for="phone">Phone number <span class="field-optional">(optional)</span></label><input id="phone" name="phone" type="tel" autocomplete="tel" maxlength="30" placeholder="09XXXXXXXXX or +639XXXXXXXXX"><small class="field-error" data-error-for="phone"></small></div>
        <div class="field"><label for="password">Password <span class="field-optional">At least 8 characters</span></label><div class="password-row"><input id="password" name="password" type="password" autocomplete="new-password" minlength="8" required><button type="button" class="password-toggle" data-password-target="password" aria-label="Show password" aria-pressed="false" title="Show password">${icon("eye", 20)}</button></div><small class="field-error" data-error-for="password"></small></div>
        <div class="field"><label for="confirm-password">Confirm password</label><div class="password-row"><input id="confirm-password" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" required><button type="button" class="password-toggle" data-password-target="confirm-password" aria-label="Show password" aria-pressed="false" title="Show password">${icon("eye", 20)}</button></div><small class="field-error" data-error-for="confirmPassword"></small></div>
        <div class="field">
          <label for="role">Register as</label>
          <select id="role" name="role">
            <option value="customer" ${defaultRole === "customer" ? "selected" : ""}>Customer — find a shop</option>
            <option value="owner" ${defaultRole === "owner" ? "selected" : ""}>Shop Owner — list my business</option>
          </select>
          <small class="field-hint">Shop Owner accounts are activated after administrator approval.</small>
          <small class="field-error" data-error-for="role"></small>
        </div>
        <div class="field terms-field"><label><input type="checkbox" name="termsAccepted" required> I accept the terms and conditions.</label><small class="field-error" data-error-for="termsAccepted"></small></div>
        <div id="register-message" aria-live="polite"></div><button id="register-button" class="btn btn-primary auth-submit" type="submit">Create account</button>
        <p class="auth-switch">Already registered? <a href="login.html"><strong>Sign in</strong></a></p>
      </form>
    </main>`);
  }
}
