/**
 * DOM helpers for form feedback. Validation rules live in logic.js; these
 * helpers only display messages, highlight controls, and clear old errors.
 */

export function setFormMessage(element, message, type = "error") {
  if (!element) return;
  element.textContent = message;
  element.className = `alert alert-${type}`;
}

function findErrorSlot(form, fieldName) {
  return Array.from(form.querySelectorAll("[data-error-for]"))
    .find((element) => element.dataset.errorFor === fieldName) || null;
}

export function clearFieldErrors(form) {
  if (!form) return;
  form.querySelectorAll("[data-error-for]").forEach((element) => {
    element.textContent = "";
  });
  form.querySelectorAll('[aria-invalid="true"]').forEach((element) => {
    element.removeAttribute("aria-invalid");
  });
}

function findRelatedControl(slot) {
  if (!slot) return null;
  const parent = slot.parentElement;
  const nearby = parent?.querySelector("input:not([type='hidden']), select, textarea");
  if (nearby) return nearby;
  return slot.closest(".field")?.querySelector("input:not([type='hidden']), select, textarea") || null;
}

/**
 * Displays field errors returned by controller validation.
 * Returns the number of errors that were rendered.
 */
export function showFieldErrors(form, errors = {}) {
  if (!form) return 0;
  clearFieldErrors(form);
  let firstControl = null;
  let count = 0;
  Object.entries(errors || {}).forEach(([fieldName, message]) => {
    if (!message) return;
    const slot = findErrorSlot(form, fieldName);
    if (!slot) return;
    slot.textContent = message;
    const control = findRelatedControl(slot);
    if (control) {
      control.setAttribute("aria-invalid", "true");
      if (!firstControl) firstControl = control;
    }
    count += 1;
  });
  if (firstControl) firstControl.focus();
  return count;
}

/** Clears the error associated with a field when the user edits it. */
export function clearFieldErrorForControl(control) {
  if (!control || typeof control.closest !== "function") return;
  control.removeAttribute("aria-invalid");
  const field = control.closest(".field");
  if (!field) return;
  field.querySelectorAll("[data-error-for]").forEach((element) => {
    element.textContent = "";
  });
}
