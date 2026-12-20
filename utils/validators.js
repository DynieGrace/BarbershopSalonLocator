const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s().-]+$/;
const PH_MOBILE_PATTERN = /^(?:09\d{9}|(?:\+?63)9\d{9})$/;
const PH_LANDLINE_PATTERN = /^0[2-8]\d{7,8}$/;

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value ?? "").trim());
}

export function normalizePhoneNumber(value) {
  return String(value ?? "").trim().replace(/[\s().-]/g, "");
}

export function getPhoneError(value, { required = false } = {}) {
  const text = String(value ?? "").trim();
  if (!text) return required ? "Phone number is required." : "";
  if (text.length > 30) return "Phone number must be 30 characters or fewer.";
  if (!PHONE_ALLOWED_PATTERN.test(text)) {
    return "Enter a valid phone number using digits and an optional leading +.";
  }
  const digits = normalizePhoneNumber(text);
  if (PH_MOBILE_PATTERN.test(digits) || PH_LANDLINE_PATTERN.test(digits)) return "";
  return "Enter a valid Philippine phone number, like 09171234567 or +639171234567.";
}

export function httpError(message, status = 400) {
  return Object.assign(new Error(message), { status, expose: true });
}
