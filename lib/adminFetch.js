import { BASE_API_URL } from "@/config";
import { clearAccessToken, getAccessToken } from "@/lib/authToken";

export async function adminFetch(url, options = {}) {
  const token = getAccessToken();
  if (!token) throw new Error("Admin authentication is required");

  const requestUrl = new URL(url, BASE_API_URL);
  const apiOrigin = new URL(BASE_API_URL).origin;
  if (requestUrl.origin !== apiOrigin) {
    throw new Error("Admin requests must target the configured API origin");
  }

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(requestUrl, { ...options, headers });
  if (response.status === 401) clearAccessToken();
  return response;
}

export async function readAdminResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("json")) {
    throw new Error(
      `The API returned a non-JSON response (HTTP ${response.status}). Check the configured API URL and ensure the API is deployed.`,
    );
  }
  return response.json();
}
