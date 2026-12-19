import { disposeShopMaps } from "../map.js";

export class View {
  constructor(root) { this.root = root; }
  render(html) {
    disposeShopMaps(this.root);
    this.root.innerHTML = html;
  }
  renderError(message) {
    const error = document.createElement("div");
    error.className = "error-state";
    error.textContent = message;
    this.root.append(error);
  }
  renderSpinner() { this.root.innerHTML = '<div class="spinner">Loading...</div>'; }
  addHandler(event, selector, handler) {
    this.root.addEventListener(event, (eventObject) => {
      const target = eventObject.target.closest(selector);
      if (target) handler(eventObject, target);
    });
  }
}
