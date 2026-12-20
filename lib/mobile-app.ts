const MOBILE_OR_APP_UA_RE =
  /touvieapp|capacitor|\bwv\b|android|iphone|ipod|ipad|mobile|webos|blackberry|iemobile|opera mini/i;

/**
 * Detecta acesso pelo app Capacitor (APK atual via WebView Android `wv` ou
 * builds futuros com `TouvieApp`) e navegadores mobile a partir dos headers HTTP.
 */
export function isMobileOrAppHeaders(headers: Pick<Headers, "get">): boolean {
  if (headers.get("sec-ch-ua-mobile") === "?1") {
    return true;
  }
  const ua = headers.get("user-agent");
  if (!ua) {
    return false;
  }
  return MOBILE_OR_APP_UA_RE.test(ua);
}
