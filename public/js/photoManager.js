import { icon } from "./icons.js";
import { escapeHtml } from "./logic.js";
import { IMAGE_ACCEPT, MAX_SHOP_IMAGES, formatFileSize, validateImageFileClient } from "./imageUtils.js";

export class ShopPhotoManager {
  constructor(root, { shopId = null, images = [], controller }) {
    this.root = root;
    this.shopId = shopId;
    this.images = Array.isArray(images) ? [...images] : [];
    this.controller = controller;
    this.pending = null;
    this.busy = false;
    this.message = { text: "", type: "" };
    this.handleClick = this.onClick.bind(this);
    this.handleChange = this.onChange.bind(this);
  }

  mount() {
    if (!this.root) return;
    this.root.addEventListener("click", this.handleClick);
    this.root.addEventListener("change", this.handleChange);
    this.render();
  }

  destroy() {
    if (this.root) {
      this.root.removeEventListener("click", this.handleClick);
      this.root.removeEventListener("change", this.handleChange);
    }
    this.clearPending();
  }

  getPendingFiles() {
    return this.pending?.mode === "add" ? this.pending.items.map((item) => item.file) : [];
  }

  clearPending() {
    if (!this.pending) return;
    const urls = this.pending.mode === "add"
      ? this.pending.items.map((item) => item.previewUrl)
      : [this.pending.previewUrl];
    urls.forEach((url) => URL.revokeObjectURL(url));
    this.pending = null;
  }

  setMessage(text = "", type = "") {
    this.message = { text, type };
  }

  imageCards(canModify) {
    return this.images.map((image, index) => {
      const id = escapeHtml(String(image.id));
      const label = `Shop photo ${index + 1}`;
      return `<figure class="shop-photo-card" data-image-id="${id}">
        <div class="shop-photo-frame">
          <img src="${escapeHtml(image.image_path)}" alt="${label}${index === 0 ? " (cover)" : ""}" loading="lazy">
          ${index === 0 ? '<span class="shop-photo-cover">Cover</span>' : ""}
        </div>
        <figcaption>
          <span class="shop-photo-label">Photo ${index + 1}</span>
          <div class="shop-photo-card-actions">
            <label class="btn btn-outline btn-sm shop-photo-replace${canModify ? "" : " is-disabled"}">
              ${icon("edit", 13)} <span>Replace</span>
              <input type="file" class="shop-photo-replace-input" data-image-id="${id}" accept="${IMAGE_ACCEPT}" ${canModify ? "" : "disabled"}>
            </label>
            <button type="button" class="btn btn-danger btn-sm shop-photo-delete" data-image-id="${id}" ${canModify ? "" : "disabled"}>${icon("trash", 13)} <span>Delete</span></button>
          </div>
        </figcaption>
      </figure>`;
    }).join("");
  }

  pendingMarkup() {
    if (!this.pending) return "";
    if (this.pending.mode === "add") {
      const { items } = this.pending;
      const count = items.length;
      const previews = items.map((item, index) => `<figure class="shop-photo-preview-item">
        <img src="${item.previewUrl}" alt="Preview of ${escapeHtml(item.file.name)}">
        <button type="button" class="shop-photo-preview-remove" data-action="remove-pending" data-index="${index}" aria-label="Remove ${escapeHtml(item.file.name)}" ${this.busy ? "disabled" : ""}>${icon("x", 14)}</button>
        <figcaption><strong>${escapeHtml(item.file.name)}</strong><small>${escapeHtml(formatFileSize(item.file.size))}</small></figcaption>
      </figure>`).join("");
      return `<div class="shop-photo-preview-panel">
        <div class="shop-photo-preview-head"><strong>Preview — ${count} selected ${count === 1 ? "photo" : "photos"}</strong><span>Review your selection before uploading.</span></div>
        <div class="shop-photo-preview-grid">${previews}</div>
        <div class="shop-photo-preview-actions">
          ${this.shopId
            ? `<button type="button" class="btn btn-primary btn-sm shop-photo-upload" ${this.busy ? "disabled" : ""}>${icon("upload", 14)} <span>${this.busy ? "Uploading..." : `Upload ${count} ${count === 1 ? "photo" : "photos"}`}</span></button>`
            : '<span class="field-hint">These photos will upload automatically when you submit the listing.</span>'}
          <button type="button" class="btn btn-ghost btn-sm shop-photo-cancel" data-action="cancel-pending" ${this.busy ? "disabled" : ""}>Cancel</button>
        </div>
      </div>`;
    }
    if (this.pending.mode === "replace") {
      const current = this.images.find((image) => String(image.id) === String(this.pending.imageId));
      return `<div class="shop-photo-preview-panel shop-photo-replace-panel">
        <div class="shop-photo-preview-head"><strong>Preview replacement</strong><span>Compare the current photo with your new selection.</span></div>
        <div class="shop-photo-replace-compare">
          <figure><img src="${escapeHtml(current?.image_path || "")}" alt="Current shop photo"><figcaption>Current photo</figcaption></figure>
          ${icon("arrow", 18)}
          <figure><img src="${this.pending.previewUrl}" alt="New shop photo preview"><figcaption>New preview · ${escapeHtml(this.pending.file.name)}</figcaption></figure>
        </div>
        <div class="shop-photo-preview-actions">
          <button type="button" class="btn btn-primary btn-sm shop-photo-replace-save" ${this.busy ? "disabled" : ""}>${icon("check", 14)} <span>${this.busy ? "Saving..." : "Save replacement"}</span></button>
          <button type="button" class="btn btn-ghost btn-sm shop-photo-cancel" data-action="cancel-pending" ${this.busy ? "disabled" : ""}>Cancel</button>
        </div>
      </div>`;
    }
    return "";
  }

  render() {
    if (!this.root) return;
    const canModify = !this.busy && !this.pending;
    const atLimit = this.images.length >= MAX_SHOP_IMAGES;
    const canAdd = canModify && !atLimit;
    const summary = this.images.length
      ? "The first photo is used as the cover in shop cards and shop details."
      : "No shop photos uploaded yet. Public pages show a clean placeholder until you add one.";
    const feedback = this.message.text
      ? `<div class="alert alert-${this.message.type === "error" ? "error" : "success"}" role="status">${escapeHtml(this.message.text)}</div>`
      : "";

    this.root.innerHTML = `<div class="shop-photo-toolbar">
        <div class="shop-photo-summary">
          <strong>${this.images.length} of ${MAX_SHOP_IMAGES} photos</strong>
          <span>${summary}</span>
        </div>
        <label class="btn btn-outline shop-photo-add${canAdd ? "" : " is-disabled"}">
          ${icon("plus", 15)} <span>${this.shopId ? "Add photos" : "Choose photos"}</span>
          <input type="file" class="shop-photo-add-input" accept="${IMAGE_ACCEPT}" multiple ${canAdd ? "" : "disabled"}>
        </label>
      </div>
      ${this.images.length
        ? `<div class="shop-photo-grid">${this.imageCards(canModify)}</div>`
        : `<div class="shop-photo-empty">${icon("image", 28)}<strong>No shop photos yet</strong><span>Upload real photos of your storefront, interior, or team. JPG, JPEG, PNG, or WEBP up to 5 MB each — up to ${MAX_SHOP_IMAGES} photos per shop.</span></div>`}
      ${this.pendingMarkup()}
      ${feedback}`;
  }

  selectAddFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    this.setMessage();
    const error = files.map(validateImageFileClient).find(Boolean);
    if (error) {
      this.setMessage(error, "error");
      this.render();
      return;
    }
    const remaining = MAX_SHOP_IMAGES - this.images.length;
    if (files.length > remaining) {
      this.setMessage(
        remaining > 0
          ? `You can add ${remaining} more ${remaining === 1 ? "photo" : "photos"} to this shop.`
          : `This shop already has the maximum of ${MAX_SHOP_IMAGES} photos. Delete a photo before adding more.`,
        "error"
      );
      this.render();
      return;
    }
    this.clearPending();
    this.pending = {
      mode: "add",
      items: files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }))
    };
    this.render();
  }

  selectReplacement(imageId, file) {
    if (!file) return;
    this.setMessage();
    const error = validateImageFileClient(file);
    if (error) {
      this.setMessage(error, "error");
      this.render();
      return;
    }
    this.clearPending();
    this.pending = {
      mode: "replace",
      imageId,
      file,
      previewUrl: URL.createObjectURL(file)
    };
    this.render();
  }

  async uploadPending() {
    if (this.busy || !this.shopId || this.pending?.mode !== "add") return;
    const files = this.pending.items.map((item) => item.file);
    this.busy = true;
    this.setMessage();
    this.render();
    try {
      const result = await this.controller.uploadShopImages(this.shopId, files);
      this.clearPending();
      this.images = Array.isArray(result.images) ? result.images : this.images;
      this.busy = false;
      this.setMessage(result.message || "Shop photos uploaded.", "success");
    } catch (error) {
      this.busy = false;
      this.setMessage(error.message || "Unable to upload shop photos. Please try again.", "error");
    }
    this.render();
  }

  async saveReplacement() {
    if (this.busy || !this.shopId || this.pending?.mode !== "replace") return;
    const { imageId, file } = this.pending;
    this.busy = true;
    this.setMessage();
    this.render();
    try {
      const result = await this.controller.replaceShopImage(this.shopId, imageId, file);
      this.clearPending();
      this.images = Array.isArray(result.images) ? result.images : this.images;
      this.busy = false;
      this.setMessage(result.message || "Shop photo replaced.", "success");
    } catch (error) {
      this.busy = false;
      this.setMessage(error.message || "Unable to replace the shop photo. Please try again.", "error");
    }
    this.render();
  }

  async deleteImage(imageId) {
    if (this.busy || !this.shopId) return;
    if (!window.confirm("Delete this shop photo? This cannot be undone.")) return;
    this.busy = true;
    this.setMessage();
    this.render();
    try {
      const result = await this.controller.deleteShopImage(this.shopId, imageId);
      this.images = Array.isArray(result.images) ? result.images : this.images;
      this.busy = false;
      this.setMessage(result.message || "Shop photo deleted.", "success");
    } catch (error) {
      this.busy = false;
      this.setMessage(error.message || "Unable to delete the shop photo. Please try again.", "error");
    }
    this.render();
  }

  onClick(event) {
    const removePending = event.target.closest('[data-action="remove-pending"]');
    if (removePending && this.pending?.mode === "add" && !this.busy) {
      const index = Number(removePending.dataset.index);
      const [removed] = this.pending.items.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      if (!this.pending.items.length) this.pending = null;
      this.setMessage();
      this.render();
      return;
    }
    if (event.target.closest('[data-action="cancel-pending"]') && !this.busy) {
      this.clearPending();
      this.setMessage();
      this.render();
      return;
    }
    if (event.target.closest(".shop-photo-upload")) {
      this.uploadPending();
      return;
    }
    if (event.target.closest(".shop-photo-replace-save")) {
      this.saveReplacement();
      return;
    }
    const deleteButton = event.target.closest(".shop-photo-delete");
    if (deleteButton && !this.busy && !this.pending) {
      this.deleteImage(deleteButton.dataset.imageId);
    }
  }

  onChange(event) {
    if (event.target.matches(".shop-photo-add-input")) {
      this.selectAddFiles(event.target.files);
      return;
    }
    if (event.target.matches(".shop-photo-replace-input")) {
      this.selectReplacement(event.target.dataset.imageId, event.target.files?.[0]);
    }
  }
}
