
const COOKIE_NAME = "laddo_session";
const SESSION_DURATION = 24 * 60 * 60 * 1000;

function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a[i] ^ b[i];
  }
  return result === 0;
}

async function digest(value) {
  return new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(value)
    )
  );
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

export async function onRequestPost(context) {
  const { request, env } = context;

  const origin = request.headers.get("Origin");
  const requestOrigin = new URL(request.url).origin;

  if (origin && origin !== requestOrigin) {
    return Response.json(
      { success: false, message: "Request not allowed." },
      { status: 403 }
    );
  }

  if (!env.BIRTHDAY_PASSWORD || !env.SESSION_SECRET) {
    return Response.json(
      { success: false, message: "Security setup incomplete." },
      { status: 503 }
    );
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { success: false, message: "Invalid request." },
      { status: 400 }
    );
  }

  const supplied = typeof body.password === "string"
    ? body.password
    : "";

  if (supplied.length > 128 || !supplied) {
    return Response.json(
      { success: false, message: "Incorrect password." },
      { status: 401 }
    );
  }

  const [actual, expected] = await Promise.all([
    digest(supplied),
    digest(env.BIRTHDAY_PASSWORD)
  ]);

  if (!equalBytes(actual, expected)) {
    return Response.json(
      { success: false, message: "Incorrect password." },
      { status: 401 }
    );
  }

  const expires = Date.now() + SESSION_DURATION;
  const signature = await sign(
    "laddo-v1:" + expires,
    env.SESSION_SECRET
  );

  const token = expires + "." + signature;

  return Response.json(
    { success: true },
    {
      headers: {
        "Set-Cookie":
          COOKIE_NAME + "=" + token +
          "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=86400",
        "Cache-Control": "no-store"
      }
    }
  );
}

export async function onRequest(context) {
  return Response.json(
    { success: false, message: "Method not allowed." },
    { status: 405 }
  );
}
