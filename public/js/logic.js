/**
 * Pure client-side logic for Mati Groom & Glow.
 *
 * This module contains validation, calculation, list filtering/sorting, and
 * Intl formatting only. It never touches the DOM, network, or database, and
 * functions return new values without modifying their input arguments.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s().-]+$/;
const PH_MOBILE_PATTERN = /^(?:09\d{9}|(?:\+?63)9\d{9})$/;
const PH_LANDLINE_PATTERN = /^0[2-8]\d{7,8}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const SERVICE_PRICE_LIMIT = 99999999.99;
const HOME_SERVICE_FEE_LIMIT = 999999.99;

/* =========================================================
   Required fields and primitive validation
   ========================================================= */

export const isBlank = (value) =>
  value === null || value === undefined || String(value).trim() === "";

/** Returns a user-facing error message, or an empty string when valid. */
export function validateRequiredField(value, label = "This field") {
  return isBlank(value) ? `${label} is required.` : "";
}

/**
 * Validates a list of required fields without mutating the source object.
 * Each entry is { name, label } and errors are keyed by field name.
 */
export function validateRequiredFields(data = {}, fields = []) {
  const source = data && typeof data === "object" ? data : {};
  return (Array.isArray(fields) ? fields : []).reduce((errors, field) => {
    const { name, label = name } = field || {};
    if (!name) return errors;
    const error = validateRequiredField(source[name], label);
    return error ? { ...errors, [name]: error } : errors;
  }, {});
}

export const validateEmail = (value) => EMAIL_PATTERN.test(String(value ?? "").trim());

export function getEmailError(value, { required = true } = {}) {
  const text = String(value ?? "").trim();
  if (!text) return required ? "Email address is required." : "";
  return validateEmail(text) ? "" : "Enter a valid email address.";
}

export function getPasswordError(value, { required = true } = {}) {
  if (isBlank(value)) return required ? "Password is required." : "";
  if (typeof value !== "string" || value.length < 8) return "Password must be at least 8 characters.";
  return "";
}

export function validatePassword(password) {
  const error = getPasswordError(password);
  if (error) throw new Error(error);
  return true;
}

export function getConfirmPasswordError(password, confirmPassword) {
  if (isBlank(confirmPassword)) return "Confirm password is required.";
  return String(password ?? "") === String(confirmPassword) ? "" : "Passwords do not match.";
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

export function validatePhoneNumber(value, options = {}) {
  const error = getPhoneError(value, options);
  if (error) throw new Error(error);
  return true;
}

export function getShopNameError(name) {
  if (isBlank(name)) return "Shop name is required.";
  const text = String(name).trim();
  if (text.length < 3) return "Shop name must be at least 3 characters.";
  if (text.length > 160) return "Shop name must be 160 characters or fewer.";
  return "";
}

export function validateShopName(name) {
  const error = getShopNameError(name);
  if (error) throw new Error(error);
  return true;
}

export function validateRequiredShopFields(data = {}) {
  if (isBlank(data?.name) || isBlank(data?.description) || isBlank(data?.address) || isBlank(data?.categoryId)) {
    throw new Error("Name, description, address, and category are required.");
  }
  return validateShopName(data.name);
}

export function getServicePriceError(price, { required = true } = {}) {
  if (isBlank(price)) return required ? "Service price is required." : "";
  const amount = Number(price);
  if (!Number.isFinite(amount) || amount < 0) return "Service price must be zero or greater.";
  if (amount > SERVICE_PRICE_LIMIT) return "Service price must be 99,999,999.99 or less.";
  return "";
}

export function validateServicePrice(price) {
  const error = getServicePriceError(price);
  if (error) throw new Error(error);
  return true;
}

export function getRatingError(rating) {
  if (isBlank(rating)) return "Rating is required.";
  const value = Number(rating);
  return Number.isInteger(value) && value >= 1 && value <= 5 ? "" : "Rating must be from 1 to 5.";
}

export function validateRating(rating) {
  const error = getRatingError(rating);
  if (error) throw new Error(error);
  return true;
}

export function getReviewCommentError(comment = "") {
  return String(comment ?? "").length > 1000
    ? "Review comments must be 1000 characters or fewer."
    : "";
}

export function validateReviewComment(comment = "") {
  const error = getReviewCommentError(comment);
  if (error) throw new Error(error);
  return true;
}

export function hasValidationErrors(errors = {}) {
  return Object.keys(errors || {}).length > 0;
}

/* =========================================================
   Form-level pure validators
   Each returns an object keyed by field name; {} means valid.
   ========================================================= */

export function getLoginErrors(data = {}) {
  const errors = {};
  const role = String(data.role ?? "").trim();
  if (!["customer", "owner"].includes(role)) errors.role = "Choose Customer or Shop Owner in Log in as.";
  const emailError = getEmailError(data.email);
  if (emailError) errors.email = emailError;
  const passwordError = getPasswordError(data.password);
  if (passwordError) errors.password = passwordError;
  return errors;
}

export function getRegistrationErrors(data = {}) {
  const errors = {};
  const name = String(data.name ?? "").trim();
  if (!name) errors.name = "Full name is required.";
  else if (name.length > 120) errors.name = "Full name must be 120 characters or fewer.";

  const emailError = getEmailError(data.email);
  if (emailError) errors.email = emailError;

  const phoneError = getPhoneError(data.phone, { required: false });
  if (phoneError) errors.phone = phoneError;

  const passwordError = getPasswordError(data.password);
  if (passwordError) errors.password = passwordError;

  const confirmError = getConfirmPasswordError(data.password, data.confirmPassword);
  if (confirmError) errors.confirmPassword = confirmError;

  if (!["customer", "owner"].includes(String(data.role ?? "").trim())) {
    errors.role = "Choose a valid account type.";
  }

  const termsAccepted = data.termsAccepted === true || data.termsAccepted === "on";
  if (!termsAccepted) errors.termsAccepted = "You must accept the terms and conditions.";
  return errors;
}

export function getProfileErrors(data = {}) {
  const errors = {};
  const name = String(data.name ?? "").trim();
  if (!name) errors.name = "Full name is required.";
  else if (name.length > 120) errors.name = "Full name must be 120 characters or fewer.";

  const phoneError = getPhoneError(data.phone, { required: false });
  if (phoneError) errors.phone = phoneError;
  return errors;
}

export function getShopErrors(data = {}) {
  const errors = {};

  const nameError = getShopNameError(data.name);
  if (nameError) errors.name = nameError;

  const rawCategoryId = data.categoryId;
  const categoryId = Number(rawCategoryId);
  if (isBlank(rawCategoryId) || !Number.isInteger(categoryId) || categoryId < 1) {
    errors.categoryId = "Choose a business type.";
  }

  const description = String(data.description ?? "");
  if (!description.trim()) errors.description = "About your business is required.";
  else if (description.length > 2000) errors.description = "About your business must be 2000 characters or fewer.";

  const address = String(data.address ?? "");
  if (!address.trim()) errors.address = "Street address is required.";
  else if (address.length > 255) errors.address = "Street address must be 255 characters or fewer.";

  const barangay = String(data.barangay ?? "");
  if (barangay.length > 120) errors.barangay = "Barangay must be 120 characters or fewer.";

  const phoneError = getPhoneError(data.phone, { required: false });
  if (phoneError) errors.phone = phoneError;

  const openingTime = String(data.openingTime ?? "").trim();
  const closingTime = String(data.closingTime ?? "").trim();
  if (!openingTime) errors.openingTime = "Opening time is required.";
  else if (!TIME_PATTERN.test(openingTime)) errors.openingTime = "Enter a valid opening time.";
  if (!closingTime) errors.closingTime = "Closing time is required.";
  else if (!TIME_PATTERN.test(closingTime)) errors.closingTime = "Enter a valid closing time.";
  if (!errors.openingTime && !errors.closingTime && closingTime <= openingTime) {
    errors.closingTime = "Closing time must be after opening time.";
  }

  const rawTotalChairs = data.totalChairs;
  const totalChairs = Number(rawTotalChairs);
  const totalValid = !isBlank(rawTotalChairs) && Number.isInteger(totalChairs) && totalChairs >= 1 && totalChairs <= 500;
  if (!totalValid) errors.totalChairs = "Total chairs must be a whole number from 1 to 500.";

  const rawAvailableChairs = data.availableChairs;
  const availableChairs = Number(rawAvailableChairs);
  const availableValid = !isBlank(rawAvailableChairs) && Number.isInteger(availableChairs) && availableChairs >= 0 && availableChairs <= 500;
  if (!availableValid) {
    errors.availableChairs = "Available chairs must be a whole number from 0 to 500.";
  } else if (totalValid && availableChairs > totalChairs) {
    errors.availableChairs = "Available chairs cannot exceed total chairs.";
  }

  const homeServiceEnabled = data.homeServiceAvailable === true || data.homeServiceAvailable === "on" || data.homeServiceAvailable === "1";
  const homeServiceArea = String(data.homeServiceArea ?? "");
  if (homeServiceArea.length > 255) errors.homeServiceArea = "Service coverage must be 255 characters or fewer.";
  else if (homeServiceEnabled && !homeServiceArea.trim()) {
    errors.homeServiceArea = "Service coverage is required when home service is enabled.";
  }

  const rawFee = data.homeServiceFee;
  if (isBlank(rawFee)) {
    if (homeServiceEnabled) errors.homeServiceFee = "Travel fee is required for home service.";
  } else {
    const fee = Number(rawFee);
    if (!Number.isFinite(fee) || fee < 0) errors.homeServiceFee = "Travel fee must be zero or greater.";
    else if (fee > HOME_SERVICE_FEE_LIMIT) errors.homeServiceFee = "Travel fee must be 999,999.99 or less.";
  }

  const rawLatitude = data.latitude;
  const rawLongitude = data.longitude;
  const hasLatitude = !isBlank(rawLatitude);
  const hasLongitude = !isBlank(rawLongitude);
  if (hasLatitude !== hasLongitude) {
    const missingField = hasLatitude ? "longitude" : "latitude";
    errors[missingField] = "Enter both latitude and longitude, or leave both empty.";
  }
  if (hasLatitude) {
    const latitude = Number(rawLatitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      errors.latitude = "Latitude must be between -90 and 90.";
    }
  }
  if (hasLongitude) {
    const longitude = Number(rawLongitude);
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      errors.longitude = "Longitude must be between -180 and 180.";
    }
  }

  const services = Array.isArray(data.services) ? data.services : [];
  if (!services.length) {
    errors.services = "Add at least one service to your listing.";
  }
  services.forEach((service, index) => {
    const serviceName = String(service?.name ?? "").trim();
    if (!serviceName) errors[`service-name-${index}`] = "Service name is required.";
    else if (serviceName.length > 120) errors[`service-name-${index}`] = "Service name must be 120 characters or fewer.";

    const serviceDescription = String(service?.description ?? "");
    if (serviceDescription.length > 255) errors[`service-description-${index}`] = "Details must be 255 characters or fewer.";

    const rawPrice = service?.price;
    if (isBlank(rawPrice)) errors[`service-price-${index}`] = "Price is required.";
    else {
      const price = Number(rawPrice);
      if (!Number.isFinite(price) || price < 0) errors[`service-price-${index}`] = "Price must be zero or greater.";
      else if (price > SERVICE_PRICE_LIMIT) errors[`service-price-${index}`] = "Price must be 99,999,999.99 or less.";
    }

    const rawDuration = service?.durationMinutes;
    if (!isBlank(rawDuration)) {
      const duration = Number(rawDuration);
      if (!Number.isInteger(duration) || duration < 1 || duration > 1440) {
        errors[`service-duration-${index}`] = "Minutes must be a whole number from 1 to 1440.";
      }
    }
  });

  return errors;
}

export function getHomeServiceRequestErrors(data = {}, now = new Date()) {
  const errors = {};

  const rawServiceId = data.serviceId;
  const serviceId = Number(rawServiceId);
  if (isBlank(rawServiceId) || !Number.isInteger(serviceId) || serviceId < 1) {
    errors.serviceId = "Choose a service.";
  }

  const nowDate = now instanceof Date ? now : new Date(now);
  const nowMs = Number.isFinite(nowDate.getTime()) ? nowDate.getTime() : Date.now();
  const todayStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();

  const dateText = String(data.requestedDate ?? "").trim();
  let parsedDate = null;
  if (!dateText) errors.requestedDate = "Preferred date is required.";
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) errors.requestedDate = "Choose a valid preferred date.";
  else {
    const [year, month, day] = dateText.split("-").map(Number);
    parsedDate = new Date(year, month - 1, day);
    const validCalendarDate = parsedDate.getFullYear() === year
      && parsedDate.getMonth() === month - 1
      && parsedDate.getDate() === day;
    if (!validCalendarDate) {
      parsedDate = null;
      errors.requestedDate = "Choose a valid preferred date.";
    } else {
      const dateStart = new Date(year, month - 1, day).getTime();
      if (dateStart < todayStart) errors.requestedDate = "Choose a future date.";
    }
  }

  const timeText = String(data.requestedTime ?? "").trim();
  if (!timeText) errors.requestedTime = "Preferred time is required.";
  else if (!TIME_PATTERN.test(timeText)) errors.requestedTime = "Choose a valid preferred time.";
  else if (parsedDate && !errors.requestedDate) {
    const [hours, minutes] = timeText.split(":").map(Number);
    const requestedAt = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate(), hours, minutes);
    if (requestedAt.getTime() <= nowMs) errors.requestedTime = "Choose a future date and time.";
  }

  const address = String(data.homeAddress ?? "");
  if (!address.trim()) errors.homeAddress = "Home address is required.";
  else if (address.length > 255) errors.homeAddress = "Home address must be 255 characters or fewer.";

  const barangay = String(data.barangay ?? "");
  if (!barangay.trim()) errors.barangay = "Barangay is required.";
  else if (barangay.length > 120) errors.barangay = "Barangay must be 120 characters or fewer.";

  const phoneError = getPhoneError(data.customerPhone, { required: true });
  if (phoneError) errors.customerPhone = phoneError;

  const note = String(data.customerNote ?? "");
  if (note.length > 1000) errors.customerNote = "Notes must be 1000 characters or fewer.";
  return errors;
}

export function getReviewErrors(data = {}) {
  const errors = {};
  const ratingError = getRatingError(data.rating);
  if (ratingError) errors.rating = ratingError;
  const commentError = getReviewCommentError(data.comment);
  if (commentError) errors.comment = commentError;
  return errors;
}

export function getAvailabilityErrors(data = {}) {
  const errors = {};
  const rawAvailable = data.availableChairs;
  const available = Number(rawAvailable);
  const total = Number(data.totalChairs);
  if (isBlank(rawAvailable) || !Number.isInteger(available) || available < 0 || available > 500) {
    errors.availableChairs = "Available chairs must be a whole number from 0 to 500.";
  } else if (!Number.isInteger(total) || total < 1 || total > 500 || available > total) {
    errors.availableChairs = "Available chairs must be between zero and the total number of chairs.";
  }
  return errors;
}

export function getRequestResponseErrors(data = {}) {
  const errors = {};
  if (!["accepted", "declined", "completed"].includes(String(data.status ?? ""))) {
    errors.status = "Choose a valid request action.";
  }
  if (String(data.responseNote ?? "").length > 500) {
    errors.responseNote = "Response notes must be 500 characters or fewer.";
  }
  return errors;
}

/* =========================================================
   Calculations
   ========================================================= */

function toNonNegativeAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

/** Returns the service price plus travel fee, rounded to two decimals. */
export function calculateBookingTotal(servicePrice, travelFee = 0) {
  const total = toNonNegativeAmount(servicePrice) + toNonNegativeAmount(travelFee);
  return Math.round((total + Number.EPSILON) * 100) / 100;
}

/** Returns the lowest and highest service price without changing the input list. */
export function summarizeServicePrices(services = []) {
  const prices = (Array.isArray(services) ? services : [])
    .map((service) => Number(service?.price))
    .filter((price) => Number.isFinite(price));
  if (!prices.length) return null;
  return { lowest: Math.min(...prices), highest: Math.max(...prices) };
}

/* =========================================================
   Filtering and sorting (all return new arrays)
   ========================================================= */

export function filterShops(shops = [], filters = {}) {
  const list = Array.isArray(shops) ? shops : [];
  const search = String(filters.search ?? "").trim().toLowerCase();
  const category = String(filters.category ?? "").trim();
  const availableOnly = filters.availableOnly === true || filters.availableOnly === "1";
  return list.filter((shop) => {
    if (!shop) return false;
    if (category && shop.category !== category) return false;
    if (availableOnly && !(Number(shop.available_chairs) > 0)) return false;
    if (!search) return true;
    const serviceNames = Array.isArray(shop.services) ? shop.services.map((service) => service?.name) : [];
    return [shop.name, shop.description, shop.address, shop.barangay, ...serviceNames]
      .some((value) => String(value ?? "").toLowerCase().includes(search));
  });
}

export function sortShops(shops = [], sort = "newest") {
  const list = [...(Array.isArray(shops) ? shops : [])];
  const byName = (a, b) => String(a?.name ?? "").localeCompare(String(b?.name ?? ""), "en-PH", { sensitivity: "base" });
  if (sort === "name") {
    return list.sort((a, b) => byName(a, b) || Number(a?.id ?? 0) - Number(b?.id ?? 0));
  }
  if (sort === "rating") {
    return list.sort((a, b) =>
      (Number(b?.average_rating) || 0) - (Number(a?.average_rating) || 0)
      || (Number(b?.review_count) || 0) - (Number(a?.review_count) || 0)
      || byName(a, b));
  }
  return list.sort((a, b) => {
    const timeA = new Date(a?.created_at ?? 0).getTime() || 0;
    const timeB = new Date(b?.created_at ?? 0).getTime() || 0;
    return timeB - timeA || Number(b?.id ?? 0) - Number(a?.id ?? 0);
  });
}

export function filterAndSortShops(shops = [], filters = {}) {
  return sortShops(filterShops(shops, filters), filters.sort || "newest");
}

export function filterServices(services = [], search = "") {
  const list = Array.isArray(services) ? services : [];
  const query = String(search ?? "").trim().toLowerCase();
  if (!query) return [...list];
  return list.filter((service) =>
    [service?.name, service?.description]
      .some((value) => String(value ?? "").toLowerCase().includes(query)));
}

export function sortServices(services = [], sort = "name") {
  const list = [...(Array.isArray(services) ? services : [])];
  const byName = (a, b) => String(a?.name ?? "").localeCompare(String(b?.name ?? ""), "en-PH", { sensitivity: "base" });
  if (sort === "price-low") {
    return list.sort((a, b) => (Number(a?.price) || 0) - (Number(b?.price) || 0) || byName(a, b));
  }
  if (sort === "price-high") {
    return list.sort((a, b) => (Number(b?.price) || 0) - (Number(a?.price) || 0) || byName(a, b));
  }
  return list.sort(byName);
}

/* =========================================================
   Intl formatting (en-PH)
   ========================================================= */

const PESO_FORMATTER = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP"
});
const DATE_FORMATTER = new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" });
const TIME_FORMATTER = new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit" });
const RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat("en-PH", { numeric: "auto" });

function toAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function formatPeso(value) {
  return PESO_FORMATTER.format(toAmount(value));
}

// Kept as a separate export for existing views; both price helpers now share
// the same Intl.NumberFormat PHP currency formatter.
export function formatPrice(value) {
  return formatPeso(value);
}

export function priceRange(shop = {}) {
  const low = shop.lowest_price;
  const high = shop.highest_price;
  if (low === null || low === undefined) return "Price not listed";
  const lowText = formatPrice(low);
  if (high === null || high === undefined || Number(high) === Number(low)) return lowText;
  return `${lowText} - ${formatPrice(high)}`;
}

export function formatHours(hours) {
  const match = String(hours || "").match(/^(\d{2}):(\d{2})-(\d{2}):(\d{2})$/);
  if (!match) return hours || "Hours not listed";
  const to12 = (hour, minute) => {
    const value = Number(hour);
    const suffix = value >= 12 ? "PM" : "AM";
    const display = value % 12 || 12;
    return `${display}:${minute} ${suffix}`;
  };
  return `${to12(match[1], match[2])} – ${to12(match[3], match[4])}`;
}

function parseDateValue(value) {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? new Date(value.getTime()) : null;
  }
  const text = String(value ?? "").trim();
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [year, month, day] = text.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    const valid = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
    return valid ? date : null;
  }
  const date = new Date(text);
  return Number.isFinite(date.getTime()) ? date : null;
}

function parseTimeValue(value) {
  const match = String(value ?? "").trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return new Date(2000, 0, 1, hours, minutes);
}

/** Formats a date/timestamp for general display; returns "" when invalid. */
export function formatDate(value) {
  const date = parseDateValue(value);
  return date ? DATE_FORMATTER.format(date) : "";
}

/** Formats a booking date (YYYY-MM-DD) using en-PH medium date style. */
export function formatBookingDate(value) {
  const text = String(value ?? "").trim().slice(0, 10);
  const date = parseDateValue(text);
  return date ? DATE_FORMATTER.format(date) : "Date pending";
}

/** Formats a booking time (HH:MM or HH:MM:SS) as a 12-hour time. */
export function formatBookingTime(value) {
  const date = parseTimeValue(value);
  return date ? TIME_FORMATTER.format(date) : "Time pending";
}

export function formatBookingDateTime(dateValue, timeValue, separator = " · ") {
  return `${formatBookingDate(dateValue)}${separator}${formatBookingTime(timeValue)}`;
}

/** Formats a past/future timestamp relative to now using Intl.RelativeTimeFormat. */
export function formatRelativeTime(value, now = Date.now()) {
  const date = parseDateValue(value);
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  if (!date || !Number.isFinite(nowMs)) return "";
  const differenceSeconds = Math.round((date.getTime() - nowMs) / 1000);
  const units = [
    { limit: 60, unit: "second", divisor: 1 },
    { limit: 3600, unit: "minute", divisor: 60 },
    { limit: 86400, unit: "hour", divisor: 3600 },
    { limit: 2592000, unit: "day", divisor: 86400 },
    { limit: 31536000, unit: "month", divisor: 2592000 },
    { limit: Infinity, unit: "year", divisor: 31536000 }
  ];
  const range = units.find((candidate) => Math.abs(differenceSeconds) < candidate.limit) || units[units.length - 1];
  return RELATIVE_TIME_FORMATTER.format(Math.round(differenceSeconds / range.divisor), range.unit);
}

export function timeAgo(value, now = Date.now()) {
  return formatRelativeTime(value, now);
}

export function initials(name, fallback = "MG") {
  const letters = String(name || "")
    .trim()
    .replace(/^(TEST|DEMO)\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
  return letters || fallback;
}

const HTML_ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};

export const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
