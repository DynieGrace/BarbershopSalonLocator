import {
  getLoginErrors,
  getRegistrationErrors,
  getProfileErrors,
  getShopErrors,
  getHomeServiceRequestErrors,
  getReviewErrors,
  getAvailabilityErrors,
  getRequestResponseErrors,
  hasValidationErrors
} from "./logic.js";
import { validateImageFileClient } from "./imageUtils.js";

function assertValid(errors) {
  if (!hasValidationErrors(errors)) return;
  const error = new Error(Object.values(errors)[0]);
  error.fieldErrors = errors;
  throw error;
}

export class Controller {
  constructor(model) { this.model = model; }
  async loadMe() { await this.model.loadMe(); }

  async login(form) {
    const data = new FormData(form);
    const payload = {
      email: String(data.get("email") ?? "").trim(),
      password: String(data.get("password") ?? ""),
      role: String(data.get("role") || "customer")
    };
    assertValid(getLoginErrors(payload));
    return this.model.login(payload);
  }

  async register(form) {
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      phone: String(data.get("phone") ?? "").trim(),
      password: String(data.get("password") ?? ""),
      confirmPassword: String(data.get("confirmPassword") ?? ""),
      role: String(data.get("role") || "customer"),
      termsAccepted: data.get("termsAccepted") === "on"
    };
    assertValid(getRegistrationErrors(payload));
    const { confirmPassword, ...registrationPayload } = payload;
    return this.model.register(registrationPayload);
  }

  async saveShop(form, id = null) {
    const data = new FormData(form);
    const serviceNames = data.getAll("serviceName");
    const serviceDescriptions = data.getAll("serviceDescription");
    const servicePrices = data.getAll("servicePrice");
    const serviceDurations = data.getAll("serviceDuration");
    const input = {
      name: String(data.get("name") ?? ""),
      description: String(data.get("description") ?? ""),
      categoryId: String(data.get("categoryId") ?? ""),
      address: String(data.get("address") ?? ""),
      barangay: String(data.get("barangay") ?? ""),
      phone: String(data.get("phone") ?? ""),
      openingTime: String(data.get("openingTime") ?? ""),
      closingTime: String(data.get("closingTime") ?? ""),
      totalChairs: String(data.get("totalChairs") ?? ""),
      availableChairs: String(data.get("availableChairs") ?? ""),
      homeServiceAvailable: data.get("homeServiceAvailable") === "on",
      homeServiceArea: String(data.get("homeServiceArea") ?? ""),
      homeServiceFee: String(data.get("homeServiceFee") ?? ""),
      latitude: String(data.get("latitude") ?? ""),
      longitude: String(data.get("longitude") ?? ""),
      services: serviceNames.map((name, index) => ({
        name: String(name ?? ""),
        description: String(serviceDescriptions[index] ?? ""),
        price: String(servicePrices[index] ?? ""),
        durationMinutes: String(serviceDurations[index] ?? "")
      }))
    };
    assertValid(getShopErrors(input));
    const payload = {
      name: input.name.trim(),
      description: input.description.trim(),
      categoryId: Number(input.categoryId),
      address: input.address.trim(),
      barangay: input.barangay.trim(),
      phone: input.phone.trim(),
      latitude: input.latitude.trim() === "" ? null : Number(input.latitude),
      longitude: input.longitude.trim() === "" ? null : Number(input.longitude),
      totalChairs: Number(input.totalChairs),
      availableChairs: Number(input.availableChairs),
      homeServiceAvailable: input.homeServiceAvailable,
      homeServiceArea: input.homeServiceArea.trim(),
      homeServiceFee: Number(input.homeServiceFee || 0),
      openingHours: `${input.openingTime.trim()}-${input.closingTime.trim()}`,
      services: input.services.map((service) => ({
        name: service.name.trim(),
        description: service.description.trim(),
        price: Number(service.price),
        durationMinutes: service.durationMinutes.trim() === "" ? null : Number(service.durationMinutes)
      }))
    };
    return this.model.saveShop(payload, id);
  }

  async requestHomeService(shopId, form) {
    const data = new FormData(form);
    const payload = {
      shopId: Number(shopId),
      serviceId: String(data.get("serviceId") ?? ""),
      requestedDate: String(data.get("requestedDate") ?? ""),
      requestedTime: String(data.get("requestedTime") ?? ""),
      homeAddress: String(data.get("homeAddress") ?? ""),
      barangay: String(data.get("barangay") ?? ""),
      customerPhone: String(data.get("customerPhone") ?? ""),
      customerNote: String(data.get("customerNote") ?? "")
    };
    assertValid(getHomeServiceRequestErrors(payload));
    return this.model.createHomeServiceRequest({
      shopId: payload.shopId,
      serviceId: Number(payload.serviceId),
      requestedDate: payload.requestedDate.trim(),
      requestedTime: payload.requestedTime.trim(),
      homeAddress: payload.homeAddress.trim(),
      barangay: payload.barangay.trim(),
      customerPhone: payload.customerPhone.trim(),
      customerNote: payload.customerNote.trim()
    });
  }

  async updateHomeServiceRequest(id, status, form) {
    const data = new FormData(form);
    const payload = {
      status: String(status ?? ""),
      responseNote: String(data.get("responseNote") || "")
    };
    assertValid(getRequestResponseErrors(payload));
    return this.model.updateOwnerRequest(id, { status: payload.status, responseNote: payload.responseNote.trim() });
  }

  async cancelHomeServiceRequest(id) {
    return this.model.cancelCustomerRequest(id);
  }

  async updateShopAvailability(id, form) {
    const data = new FormData(form);
    const availableChairs = String(data.get("availableChairs") ?? "");
    const totalChairs = form.querySelector('[name="availableChairs"]')?.max ?? "";
    assertValid(getAvailabilityErrors({ availableChairs, totalChairs }));
    return this.model.updateShopAvailability(id, Number(availableChairs));
  }

  async submitReview(shopId, form) {
    const data = new FormData(form);
    const payload = {
      rating: String(data.get("rating") ?? ""),
      comment: String(data.get("comment") || "")
    };
    assertValid(getReviewErrors(payload));
    return this.model.createReview({
      shopId,
      rating: Number(payload.rating),
      comment: payload.comment.trim()
    });
  }

  async deleteShop(id) {
    await this.model.deleteShop(id);
    await Promise.allSettled([
      this.model.loadOwnerShops(),
      this.model.loadOwnerReviews(),
      this.model.loadOwnerRequests()
    ]);
  }

  async toggleBookmark(id, shouldSave) {
    await this.model.setBookmark(id, shouldSave);
    await this.model.loadShop(id);
  }

  async removeBookmark(id) {
    await this.model.removeBookmark(id);
  }

  async approveShop(id) { await this.model.approveShop(id); await this.model.loadAdmin(); }
  async rejectShop(id, reason) {
    const trimmedReason = String(reason ?? "").trim();
    if (!trimmedReason) throw new Error("A rejection reason is required.");
    await this.model.rejectShop(id, trimmedReason);
    await this.model.loadAdmin();
  }
  async approveOwner(id) { await this.model.approveOwner(id); await this.model.loadAdmin(); }
  async rejectOwner(id) { await this.model.rejectOwner(id); await this.model.loadAdmin(); }

  async updateProfile(form) {
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? "").trim(),
      phone: String(data.get("phone") ?? "").trim()
    };
    assertValid(getProfileErrors(payload));
    await this.model.updateProfile(payload);
  }

  async uploadShopImages(shopId, files) {
    if (!files?.length) throw new Error("Choose at least one image to upload.");
    const error = files.map(validateImageFileClient).find(Boolean);
    if (error) throw new Error(error);
    return this.model.uploadShopImages(shopId, files);
  }
  async replaceShopImage(shopId, imageId, file) {
    const error = validateImageFileClient(file);
    if (error) throw new Error(error);
    return this.model.replaceShopImage(shopId, imageId, file);
  }
  async deleteShopImage(shopId, imageId) {
    return this.model.deleteShopImage(shopId, imageId);
  }
  async uploadProfileImage(file) {
    const error = validateImageFileClient(file);
    if (error) throw new Error(error);
    return this.model.uploadProfileImage(file);
  }
  async deleteProfileImage() {
    return this.model.deleteProfileImage();
  }
}
