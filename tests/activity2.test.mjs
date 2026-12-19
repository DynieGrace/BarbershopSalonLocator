import assert from "node:assert/strict";
import {
  validateEmail,
  getEmailError,
  validateRequiredField,
  validateRequiredFields,
  validatePassword,
  getPasswordError,
  getConfirmPasswordError,
  validatePhoneNumber,
  getPhoneError,
  validateShopName,
  validateRequiredShopFields,
  validateServicePrice,
  validateRating,
  validateReviewComment,
  getLoginErrors,
  getRegistrationErrors,
  getProfileErrors,
  getShopErrors,
  getHomeServiceRequestErrors,
  getReviewErrors,
  getAvailabilityErrors,
  getRequestResponseErrors,
  hasValidationErrors,
  calculateBookingTotal,
  summarizeServicePrices,
  filterShops,
  sortShops,
  filterAndSortShops,
  filterServices,
  sortServices,
  formatPeso,
  formatPrice,
  priceRange,
  formatHours,
  formatDate,
  formatBookingDate,
  formatBookingTime,
  formatBookingDateTime,
  formatRelativeTime,
  timeAgo,
  escapeHtml,
  initials
} from "../public/js/logic.js";

let passed = 0;
const failures = [];

function test(name, callback) {
  try {
    callback();
    passed += 1;
  } catch (error) {
    failures.push({ name, error });
  }
}

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

/* Email validation */
test("accepts common valid email formats", () => {
  for (const email of ["name@example.com", "user.name+tag@sub.example.ph", " USER@Example.COM "]) {
    assert.equal(validateEmail(email), true, email);
    assert.equal(getEmailError(email), "", email);
  }
});

test("rejects invalid email formats with clear errors", () => {
  for (const email of ["", "plainaddress", "name@", "@example.com", "name@example", "name@@example.com", "name example@x.com"]) {
    assert.equal(validateEmail(email), false, email);
  }
  assert.equal(getEmailError(""), "Email address is required.");
  assert.equal(getEmailError("bad-email"), "Enter a valid email address.");
  assert.equal(getEmailError("", { required: false }), "");
});

/* Required field validation */
test("validates required fields and preserves input objects", () => {
  assert.equal(validateRequiredField("   ", "Full name"), "Full name is required.");
  assert.equal(validateRequiredField("Ana", "Full name"), "");
  const input = deepFreeze({ name: "", email: "ana@example.com" });
  const errors = validateRequiredFields(input, [
    { name: "name", label: "Full name" },
    { name: "email", label: "Email" }
  ]);
  assert.deepEqual(errors, { name: "Full name is required." });
  assert.deepEqual(input, { name: "", email: "ana@example.com" });
});

/* Password and confirmation validation */
test("checks password requirements and confirmation matching", () => {
  assert.equal(getPasswordError("Test1234!"), "");
  assert.equal(getPasswordError(""), "Password is required.");
  assert.equal(getPasswordError("short"), "Password must be at least 8 characters.");
  assert.equal(validatePassword("Test1234!"), true);
  assert.throws(() => validatePassword("1234567"), /at least 8 characters/);

  assert.equal(getConfirmPasswordError("Test1234!", "Test1234!"), "");
  assert.equal(getConfirmPasswordError("Test1234!", "Different1!"), "Passwords do not match.");
  assert.equal(getConfirmPasswordError("Test1234!", ""), "Confirm password is required.");
});

/* Phone validation */
test("accepts valid Philippine phone formats", () => {
  for (const phone of ["09171234567", "+639171234567", "639171234567", "+63 917 123 4567", "(087) 123-4567"]) {
    assert.equal(getPhoneError(phone), "", phone);
    assert.equal(validatePhoneNumber(phone), true, phone);
  }
  assert.equal(getPhoneError(""), "");
  assert.equal(getPhoneError("", { required: true }), "Phone number is required.");
});

test("rejects invalid phone formats", () => {
  for (const phone of ["12345", "0917123456", "0917123456789", "phone-number", "0917-CALL-NOW", "+1 555 123 4567"]) {
    assert.notEqual(getPhoneError(phone), "", phone);
  }
  assert.throws(() => validatePhoneNumber("12345"), /valid Philippine phone number/);
  assert.throws(() => validatePhoneNumber("", { required: true }), /required/);
});

/* Activity 1 validator wrappers */
test("preserves existing shop, service, rating, and comment validators", () => {
  assert.equal(validateShopName("Glow Hair Studio"), true);
  assert.throws(() => validateShopName("A"), /at least 3/);
  assert.throws(
    () => validateRequiredShopFields({ name: "Glow", description: "", address: "Mati", categoryId: "1" }),
    /Name, description, address, and category are required/
  );
  assert.equal(validateRequiredShopFields({ name: "Glow", description: "Haircuts", address: "Mati", categoryId: "1" }), true);
  assert.equal(validateServicePrice("120.50"), true);
  assert.throws(() => validateServicePrice(-1), /zero or greater/);
  assert.throws(() => validateServicePrice("not-a-number"), /zero or greater/);
  assert.equal(validateRating(5), true);
  assert.throws(() => validateRating(0), /from 1 to 5/);
  assert.throws(() => validateRating(2.5), /from 1 to 5/);
  assert.equal(validateReviewComment("Great service!"), true);
  assert.throws(() => validateReviewComment("x".repeat(1001)), /1000 characters or fewer/);
});

/* Form-level validators */
test("validates login fields", () => {
  assert.deepEqual(getLoginErrors({ email: "test.customer@example.com", password: "Test1234!", role: "customer" }), {});
  const errors = getLoginErrors({ email: "bad", password: "short", role: "admin" });
  assert.ok(errors.role);
  assert.ok(errors.email);
  assert.ok(errors.password);
  assert.equal(hasValidationErrors(errors), true);
  assert.equal(hasValidationErrors({}), false);
});

test("validates registration fields including confirm password and terms", () => {
  const valid = {
    name: "Juan Dela Cruz",
    email: "juan@example.com",
    phone: "09171234567",
    password: "Test1234!",
    confirmPassword: "Test1234!",
    role: "customer",
    termsAccepted: true
  };
  assert.deepEqual(getRegistrationErrors(valid), {});
  const errors = deepFreeze(getRegistrationErrors({
    name: " ",
    email: "juan@",
    phone: "12345",
    password: "short",
    confirmPassword: "mismatch",
    role: "other",
    termsAccepted: false
  }));
  for (const field of ["name", "email", "phone", "password", "confirmPassword", "role", "termsAccepted"]) {
    assert.ok(errors[field], field);
  }
  const mismatch = getRegistrationErrors({ ...valid, confirmPassword: "Different1!" });
  assert.equal(mismatch.confirmPassword, "Passwords do not match.");
  const missingTerms = getRegistrationErrors({ ...valid, termsAccepted: false });
  assert.ok(missingTerms.termsAccepted);
});

test("validates customer and owner profile contact fields", () => {
  assert.deepEqual(getProfileErrors({ name: "Ana Santos", phone: "09171234567" }), {});
  assert.deepEqual(getProfileErrors({ name: "Ana Santos", phone: "" }), {});
  assert.ok(getProfileErrors({ name: "", phone: "bad" }).name);
  assert.ok(getProfileErrors({ name: "Ana Santos", phone: "bad" }).phone);
});

test("validates add/edit shop data, ranges, coordinates, and service rows", () => {
  const validShop = {
    name: "Glow Hair Studio",
    description: "Haircuts and styling in Mati.",
    categoryId: "1",
    address: "123 Rizal Street",
    barangay: "Central",
    phone: "09171234567",
    openingTime: "09:00",
    closingTime: "18:00",
    totalChairs: "4",
    availableChairs: "2",
    homeServiceAvailable: true,
    homeServiceArea: "Poblacion and nearby barangays",
    homeServiceFee: "50",
    latitude: "7.123456",
    longitude: "126.456789",
    services: [
      { name: "Haircut", description: "Classic cut", price: "120", durationMinutes: "30" },
      { name: "Shave", description: "", price: "80", durationMinutes: "" }
    ]
  };
  assert.deepEqual(getShopErrors(deepFreeze(validShop)), {});

  const invalid = {
    name: "A",
    description: " ",
    categoryId: "",
    address: "",
    barangay: "x".repeat(121),
    phone: "not-a-phone",
    openingTime: "18:00",
    closingTime: "09:00",
    totalChairs: "0",
    availableChairs: "abc",
    homeServiceAvailable: true,
    homeServiceArea: "",
    homeServiceFee: "-5",
    latitude: "100",
    longitude: "bad",
    services: [
      { name: "", description: "x".repeat(256), price: "-1", durationMinutes: "0" },
      { name: "Beard Trim", description: "", price: "150", durationMinutes: "2000" }
    ]
  };
  const errors = getShopErrors(invalid);
  for (const key of [
    "name", "description", "categoryId", "address", "barangay", "phone", "closingTime",
    "totalChairs", "availableChairs", "homeServiceArea", "homeServiceFee", "latitude", "longitude",
    "service-name-0", "service-description-0", "service-price-0", "service-duration-0", "service-duration-1"
  ]) {
    assert.ok(errors[key], key);
  }
  assert.ok(getShopErrors({ ...validShop, availableChairs: "5" }).availableChairs);
  assert.ok(getShopErrors({ ...validShop, services: [] }).services);
  assert.ok(getShopErrors({ ...validShop, latitude: "", longitude: "126.4" }).latitude);
  assert.deepEqual(getShopErrors({ ...validShop, phone: "", homeServiceAvailable: false, homeServiceArea: "", homeServiceFee: "" }), {});
});

test("validates home-service request date, time, phone, address, and notes", () => {
  const now = new Date(2026, 11, 19, 9, 0, 0);
  const valid = {
    shopId: 1,
    serviceId: "3",
    requestedDate: "2026-12-20",
    requestedTime: "10:30",
    homeAddress: "45 Mabini Street",
    barangay: "Central",
    customerPhone: "09171234567",
    customerNote: "Please ring the gate."
  };
  assert.deepEqual(getHomeServiceRequestErrors(deepFreeze(valid), now), {});
  const blankErrors = getHomeServiceRequestErrors({}, now);
  for (const field of ["serviceId", "requestedDate", "requestedTime", "homeAddress", "barangay", "customerPhone"]) {
    assert.ok(blankErrors[field], field);
  }
  assert.equal(getHomeServiceRequestErrors({ ...valid, requestedDate: "2026-12-18" }, now).requestedDate, "Choose a future date.");
  assert.equal(getHomeServiceRequestErrors({ ...valid, requestedDate: "2026-12-19", requestedTime: "08:00" }, now).requestedTime, "Choose a future date and time.");
  assert.equal(getHomeServiceRequestErrors({ ...valid, requestedDate: "2026-02-30" }, now).requestedDate, "Choose a valid preferred date.");
  assert.equal(getHomeServiceRequestErrors({ ...valid, requestedTime: "25:00" }, now).requestedTime, "Choose a valid preferred time.");
  assert.ok(getHomeServiceRequestErrors({ ...valid, customerPhone: "12345" }, now).customerPhone);
  assert.ok(getHomeServiceRequestErrors({ ...valid, customerNote: "x".repeat(1001) }, now).customerNote);
});

test("validates reviews, availability, and owner request responses", () => {
  assert.deepEqual(getReviewErrors({ rating: "5", comment: "Great service" }), {});
  assert.ok(getReviewErrors({ rating: "0", comment: "x".repeat(1001) }).rating);
  assert.ok(getReviewErrors({ rating: "0", comment: "x".repeat(1001) }).comment);
  assert.deepEqual(getAvailabilityErrors({ availableChairs: "3", totalChairs: "10" }), {});
  assert.ok(getAvailabilityErrors({ availableChairs: "-1", totalChairs: "10" }).availableChairs);
  assert.ok(getAvailabilityErrors({ availableChairs: "11", totalChairs: "10" }).availableChairs);
  assert.deepEqual(getRequestResponseErrors({ status: "accepted", responseNote: "See you soon." }), {});
  assert.ok(getRequestResponseErrors({ status: "invalid", responseNote: "x".repeat(501) }).status);
  assert.ok(getRequestResponseErrors({ status: "accepted", responseNote: "x".repeat(501) }).responseNote);
});

/* Calculations */
test("calculates booking totals and summarizes service prices", () => {
  assert.equal(calculateBookingTotal(120, 50), 170);
  assert.equal(calculateBookingTotal("199.99", "50.01"), 250);
  assert.equal(calculateBookingTotal(0, 0), 0);
  assert.equal(calculateBookingTotal(-50, 25), 25);
  assert.equal(calculateBookingTotal("bad", 20), 20);
  const services = deepFreeze([{ price: "150.50" }, { price: "80" }, { price: "bad" }]);
  assert.deepEqual(summarizeServicePrices(services), { lowest: 80, highest: 150.5 });
  assert.equal(summarizeServicePrices([]), null);
  assert.deepEqual(services, [{ price: "150.50" }, { price: "80" }, { price: "bad" }]);
});

/* Intl formatting */
test("formats Philippine peso amounts with Intl.NumberFormat", () => {
  assert.equal(formatPeso(1250.5), "₱1,250.50");
  assert.equal(formatPeso("80"), "₱80.00");
  assert.equal(formatPeso(null), "₱0.00");
  assert.equal(formatPrice(1250.5), "₱1,250.50");
  assert.equal(priceRange({ lowest_price: "80", highest_price: "80" }), "₱80.00");
  assert.equal(priceRange({ lowest_price: "80", highest_price: "150" }), "₱80.00 - ₱150.00");
  assert.equal(priceRange({ lowest_price: "80", highest_price: null }), "₱80.00");
  assert.equal(priceRange({}), "Price not listed");
});

test("formats dates, booking dates/times, and relative times with Intl", () => {
  assert.equal(formatDate("2026-12-20"), "Dec 20, 2026");
  assert.equal(formatDate(""), "");
  assert.equal(formatBookingDate("2026-12-20T00:00:00.000Z"), "Dec 20, 2026");
  assert.equal(formatBookingDate("not-a-date"), "Date pending");
  assert.equal(formatBookingTime("14:30"), "2:30 PM");
  assert.equal(formatBookingTime("14:30:00"), "2:30 PM");
  assert.equal(formatBookingTime("99:99"), "Time pending");
  assert.equal(formatBookingDateTime("2026-12-20", "14:30"), "Dec 20, 2026 · 2:30 PM");
  assert.equal(formatHours("09:00-18:00"), "9:00 AM – 6:00 PM");

  const now = new Date(2026, 11, 19, 12, 0, 0);
  assert.equal(formatRelativeTime(new Date(2026, 11, 17, 12, 0, 0), now), "2 days ago");
  assert.equal(timeAgo(new Date(2026, 11, 18, 12, 0, 0), now), "yesterday");
  assert.equal(formatRelativeTime(new Date(2026, 11, 19, 11, 0, 0), now), "1 hour ago");
  assert.equal(formatRelativeTime(new Date(2026, 11, 21, 12, 0, 0), now), "in 2 days");
  assert.equal(formatRelativeTime(now, now), "now");
});

/* Filtering and sorting */
test("filters and sorts shops without mutating the original list", () => {
  const shops = deepFreeze([
    {
      id: 1,
      name: "Beta Cuts",
      description: "Classic barbershop",
      category: "Barbershop",
      address: "Rizal Street",
      barangay: "Central",
      available_chairs: 2,
      average_rating: "4.2",
      review_count: 8,
      created_at: "2026-12-18T10:00:00.000Z",
      services: [{ name: "Fade" }, { name: "Shave" }]
    },
    {
      id: 2,
      name: "Alpha Salon",
      description: "Hair and beauty",
      category: "Salon",
      address: "Mabini Street",
      barangay: "Dahican",
      available_chairs: 0,
      average_rating: "4.9",
      review_count: 20,
      created_at: "2026-12-19T10:00:00.000Z",
      services: [{ name: "Hair Spa" }]
    },
    {
      id: 3,
      name: "Gamma Studio",
      description: "Modern grooming",
      category: "Barbershop",
      address: "Bonifacio Street",
      barangay: "Central",
      available_chairs: 1,
      average_rating: "4.5",
      review_count: 12,
      created_at: "2026-12-17T10:00:00.000Z",
      services: [{ name: "Beard Trim" }]
    }
  ]);

  assert.deepEqual(filterShops(shops, { search: "fade" }).map((shop) => shop.id), [1]);
  assert.deepEqual(filterShops(shops, { category: "Barbershop" }).map((shop) => shop.id), [1, 3]);
  assert.deepEqual(filterShops(shops, { availableOnly: "1" }).map((shop) => shop.id), [1, 3]);
  assert.deepEqual(sortShops(shops, "name").map((shop) => shop.id), [2, 1, 3]);
  assert.deepEqual(sortShops(shops, "newest").map((shop) => shop.id), [2, 1, 3]);
  assert.deepEqual(sortShops(shops, "rating").map((shop) => shop.id), [2, 3, 1]);
  assert.deepEqual(filterAndSortShops(shops, { category: "Barbershop", sort: "name" }).map((shop) => shop.id), [1, 3]);
  assert.deepEqual(shops.map((shop) => shop.id), [1, 2, 3]);
});

test("filters and sorts service lists without mutating the original list", () => {
  const services = deepFreeze([
    { id: 1, name: "Shave", description: "Straight razor shave", price: 80 },
    { id: 2, name: "Haircut", description: "Classic cut", price: 120 },
    { id: 3, name: "Beard Trim", description: "Trim and shape", price: 60 }
  ]);
  assert.deepEqual(filterServices(services, "shave").map((service) => service.id), [1]);
  assert.deepEqual(filterServices(services, "trim").map((service) => service.id), [3]);
  assert.deepEqual(sortServices(services, "name").map((service) => service.id), [3, 2, 1]);
  assert.deepEqual(sortServices(services, "price-low").map((service) => service.id), [3, 1, 2]);
  assert.deepEqual(sortServices(services, "price-high").map((service) => service.id), [2, 1, 3]);
  assert.deepEqual(services.map((service) => service.id), [1, 2, 3]);
});

test("preserves Activity 1 escaping and initials helpers", () => {
  assert.equal(escapeHtml(`<a href="x">&'`), "&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  assert.equal(initials("Test Juan Dela Cruz"), "JD");
  assert.equal(initials("", "MG"), "MG");
});

if (failures.length) {
  console.error(`\n${passed} passed, ${failures.length} failed`);
  failures.forEach(({ name, error }) => console.error(`FAIL: ${name}\n  ${error.stack || error.message}`));
  process.exitCode = 1;
} else {
  console.log(`Activity 2 tests passed: ${passed}/${passed}`);
}
