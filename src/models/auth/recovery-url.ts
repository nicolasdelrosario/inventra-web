export function recoveryBaseUrl(value: string, nodeEnv: string) {
  const url = new URL(value);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const loopback = host === "localhost" || host.endsWith(".localhost") || host === "::1" ||
    /^127(?:\.\d{1,3}){3}$/.test(host);
  if (
    url.username || url.password || url.search || url.hash ||
    (url.protocol !== "https:" && !(nodeEnv !== "production" && loopback && url.protocol === "http:"))
  ) throw new Error("APP_URL must be HTTPS without credentials, query, or fragment");
  return url;
}
