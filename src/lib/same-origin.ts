/**
 * Cross-site write protection.
 *
 * A page on another website can make its visitors' browsers POST to our API
 * (form posts and text/plain or multipart fetches need no CORS preflight),
 * and every visitor brings a fresh IP, so per-IP rate limits never trip. The
 * attacker can't read the responses, but the submissions and the paid AI calls
 * still happen. Browsers say where a request came from, so refuse state-changing
 * requests that a browser marks as coming from another site.
 *
 * Requests with neither header (curl, server-to-server) are allowed: they are
 * not riding on anyone's browser, and the rate limits already apply to them.
 */
const STATE_CHANGING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function isCrossSiteWrite(request: Request): boolean {
  if (!STATE_CHANGING.has(request.method)) return false;

  // Sent by all current browsers. "none" = typed or bookmarked by the user.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite !== "same-origin" && fetchSite !== "none";

  // Older browsers: fall back to comparing Origin with the host we serve.
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host");

  try {
    return new URL(origin).host !== host;
  } catch {
    // "null" (sandboxed frames, data: URLs) or garbage.
    return true;
  }
}
