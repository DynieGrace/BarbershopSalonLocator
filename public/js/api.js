import { API_BASE } from "./config.js";

/**
 * Small fetch wrapper for the Mati Groom & Glow REST API.
 * Supports JSON bodies and FormData uploads, and turns failed
 * responses into readable Error objects for the views.
 */
export async function api(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      body,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...headers
      }
    });
  } catch (error) {
    throw new Error(`Unable to reach the server. Please check your connection. (${error.message})`);
  }

  if (response.status === 204) return null;
  const data = (await response.json().catch(() => ({}))) ?? {};
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}
