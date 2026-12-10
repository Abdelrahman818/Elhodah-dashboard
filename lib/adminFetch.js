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
