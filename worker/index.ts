/**
 * Cloudflare Worker Entry Point — Digital Tools Guide (Atlas 3.0)
 *
 * Implements strict zone isolation:
 * 1. Public Zone: read-only static site + anonymous `/api/t` telemetry.
 * 2. Admin Zone: `/admin` & `/api/admin/*` strictly gated by server-verified HMAC-SHA256 HttpOnly cookie
 *    (+ optional 2FA TOTP), returning 401/403 with zero data leak when unauthenticated.
 * 3. Threat Edge Layer: single-strike 403 block ONLY for high-confidence exploit/scanner traps,
 *    with zero false positives on normal browsing, price checking, downloads, speedtests, or shared NAT.
 */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { withSecurityHeaders, type WorkerEnv } from "./security";
import { handleBackendApiOrAdmin } from "./standalone-admin-worker";
export { handleBackendApiOrAdmin } from "./standalone-admin-worker";

const worker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const handled = await handleBackendApiOrAdmin(request, env);
    if (handled) return handled;

    const url = new URL(request.url);

    // 8. Image optimization
    if (url.pathname === "/_vinext/image" && env.IMAGES) {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      const imgRes = await handleImageOptimization(
        request,
        {
          fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
          transformImage: async (body, { width, format, quality }) => {
            const result = await env.IMAGES!.input(body)
              .transform(width > 0 ? { width } : {})
              .output({ format, quality });
            return result.response();
          },
        },
        allowedWidths,
      );
      return withSecurityHeaders(imgRes);
    }

    // 9. Public site rendering via Vinext / Next.js App Router
    const appResponse = await handler.fetch(request);
    return withSecurityHeaders(appResponse);
  },
};

export default worker;
