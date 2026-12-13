export function makeTestToken(
  exp = Math.floor(Date.now() / 1000) + 3600,
  subject = "test-customer",
) {
  const payload = btoa(JSON.stringify({
    sub: subject,
    exp,
  }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

  return `eyJhbGciOiJIUzI1NiJ9.${payload}.test`;
}

export const CUSTOMER_TOKEN = makeTestToken();

export const ADMIN_TOKEN = makeTestToken(
  Math.floor(Date.now() / 1000) + 3600,
  "test-admin",
);
