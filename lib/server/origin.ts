const HOST_RE = /^(?:localhost|127\.0\.0\.1|[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*)(?::\d{1,5})?$/;

function headerValue(value: string | null | undefined) {
  return value?.split(",")[0]?.trim() ?? "";
}

// Vercel 뒤에서는 내부 주소가 아니라 공개 Host를 써야 메일 링크가 localhost로 가지 않는다.
export function publicOrigin(headers: { get(name: string): string | null }, fallbackOrigin: string) {
  const host = [headerValue(headers.get("x-forwarded-host")), headerValue(headers.get("host"))].find((h) => HOST_RE.test(h));
  if (!host) return fallbackOrigin.replace(/\/$/, "");
  const protoHeader = headerValue(headers.get("x-forwarded-proto")).toLowerCase();
  const local = /^(localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(host);
  const proto = protoHeader === "http" || protoHeader === "https" ? protoHeader : local ? "http" : "https";
  return `${proto}://${host}`;
}
