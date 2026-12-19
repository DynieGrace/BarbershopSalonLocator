import { icon } from "./icons.js";
import { escapeHtml, initials } from "./logic.js";
import { IMAGE_ACCEPT, formatFileSize, validateImageFileClient } from "./imageUtils.js";

export class ProfilePhotoManager {
  constructor(root, { controller, user }) {
    this.root = root;
    this.controller = controller;
    this.user = user || {};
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

  clearPending() {
    if (this.pending?.previewUrl) URL.revokeObjectURL(this.pending.previewUrl);
    this.pending = null;
  }

  selectFile(file) {
    if (!file) return;
    this.message = { text: "", type: "" };
    const error = validateImageFileClient(file);
    if (error) {
      this.message = { text: error, type: "error" };
      this.render();
      return;
    }
    this.clearPending();
    this.pending = { file, previewUrl: URL.createObjectURL(file) };
    this.render();
  }

  async savePending() {
    if (this.busy || !this.pending) return;
    const file = this.pending.file;
    this.busy = true;
    this.message = { text: "", type: "" };
    this.render();
    try {
      const result = await this.controller.uploadProfileImage(file);
      this.clearPending();
      this.user = result.user || this.user;
      this.busy = false;
      this.message = { text: result.message || "Profile picture updated.", type: "success" };
    } catch (error) {
      this.busy = false;
      this.message = { text: error.message || "Unable to upload your profile picture. Please try again.", type: "error" };
    }
    this.render();
  }

  async removePhoto() {
    if (this.busy) return;
    if (!window.confirm("Remove your profile picture? Your shop photos will not be affected.")) return;
    this.busy = true;
    this.message = { text: "", type: "" };
    this.render();
    try {
      const result = await this.controller.deleteProfileImage();
      this.user = result.user || this.user;
      this.busy = false;
      this.message = { text: result.message || "Profile picture removed.", type: "success" };
    } catch (error) {
      this.busy = false;
      this.message = { text: error.message || "Unable to remove your profile picture. Please try again.", type: "error" };
    }
    this.render();
  }

  render() {
    if (!this.root) return;
    const hasPhoto = Boolean(this.user.profile_image);
    const canPick = !this.busy && !this.pending;
    const feedback = this.message.text
      ? `<div class="alert alert-${this.message.type === "error" ? "error" : "success"}" role="status">${escapeHtml(this.message.text)}</div>`
      : "";
    const preview = this.pending
      ? `<div class="profile-photo-preview">
          <div class="profile-photo-preview-frame">
            <img src="${this.pending.previewUrl}" alt="Preview of new profile picture">
          </div>
          <div class="profile-photo-preview-copy">
            <strong>Preview before saving</strong>
            <span>${escapeHtml(this.pending.file.name)} · ${escapeHtml(formatFileSize(this.pending.file.size))}</span>
            <div class="profile-photo-preview-actions">
              <button type="button" class="btn btn-gold btn-sm profile-photo-save" ${this.busy ? "disabled" : ""}>${icon("check", 14)} <span>${this.busy ? "Saving..." : "Save photo"}</span></button>
              <button type="button" class="btn btn-sm profile-photo-cancel" data-action="cancel" ${this.busy ? "disabled" : ""}>Cancel</button>
            </div>
          </div>
        </div>`
      : "";

    this.root.innerHTML = `
      <div class="profile-photo-stage">
        ${hasPhoto
          ? `<img class="profile-avatar profile-avatar-img" src="${escapeHtml(this.user.profile_image)}" alt="${escapeHtml(this.user.name || "Account")} profile picture">`
          : `<div class="profile-avatar" aria-hidden="true">${escapeHtml(initials(this.user.name || "", "MG"))}</div>`}
      </div>
      <div class="profile-photo-actions">
        <label class="btn btn-gold btn-sm profile-photo-pick${canPick ? "" : " is-disabled"}">
          ${icon(hasPhoto ? "edit" : "upload", 14)} <span>${hasPhoto ? "Change photo" : "Upload photo"}</span>
          <input type="file" class="profile-photo-input" accept="${IMAGE_ACCEPT}" ${canPick ? "" : "disabled"}>
        </label>
        ${hasPhoto ? `<button type="button" class="btn btn-sm profile-photo-remove" ${canPick ? "" : "disabled"}>${icon("trash", 14)} <span>Remove</span></button>` : ""}
      </div>
      <small class="profile-photo-hint">Personal profile picture for your account — kept separate from your shop photos.</small>
      ${preview}
      ${feedback}`;
  }

  async onClick(event) {
    if (event.target.closest('[data-action="cancel"]') && !this.busy) {
      this.clearPending();
      this.message = { text: "", type: "" };
      this.render();
      return;
    }
    if (event.target.closest(".profile-photo-save")) {
      await this.savePending();
      return;
    }
    if (event.target.closest(".profile-photo-remove") && !this.pending) {
      await this.removePhoto();
    }
  }

  onChange(event) {
    if (event.target.matches(".profile-photo-input")) {
      this.selectFile(event.target.files?.[0]);
    }
  }
}
