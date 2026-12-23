
const COOKIE_NAME = "laddo_session";

function readCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";
  const prefix = name + "=";

  for (const part of cookies.split(";")) {
    const item = part.trim();
    if (item.startsWith(prefix)) {
      return item.slice(prefix.length);
    }
  }
  return "";
}

function equalStrings(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value)
  );

  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function validSession(request, secret) {
  const token = readCookie(request, COOKIE_NAME);
  const parts = token.split(".");

  if (parts.length !== 2) return false;

  const expires = Number(parts[0]);
  if (!Number.isSafeInteger(expires) || expires <= Date.now()) {
    return false;
  }

  const expected = await sign("laddo-v1:" + expires, secret);
  return equalStrings(parts[1], expected);
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  // Login page and password endpoint must remain accessible.
  if (path === "/login.html" || path === "/api/unlock") {
    return context.next();
  }

  // Logout: remove the session cookie.
  if (path === "/api/logout" && request.method === "POST") {
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": COOKIE_NAME +
          "=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0",
        "Cache-Control": "no-store"
      }
    });
  }

  if (!env.SESSION_SECRET) {
    return new Response("Security configuration missing.", {
      status: 503
    });
  }

  try {
    if (await validSession(request, env.SESSION_SECRET)) {
      return context.next();
    }
  } catch (error) {
    // Invalid sessions are treated as unauthenticated.
  }

  const next = path + url.search;
  return Response.redirect(
    url.origin + "/login.html?next=" + encodeURIComponent(next),
    302
  );
}
