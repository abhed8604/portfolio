import { HONEYPOT_FIELD, type ContactResponse } from "@/lib/contact/api";
import { createRateLimiter } from "@/lib/contact/rate-limit";
import { sendContactEmail } from "@/lib/contact/send";
import { validateContact } from "@/lib/contact/validate";

const MAX_BODY_LENGTH = 20_000;
const rateLimiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

const respond = (body: ContactResponse, status: number) => Response.json(body, { status });

export async function POST(request: Request) {
  if (!isSameSite(request)) return respond({ ok: false, code: "rejected" }, 403);

  const input = await readBody(request);
  if (!input) return respond({ ok: false, code: "invalid" }, 400);

  // Say it failed rather than fake a success, in case a real person's browser filled the field in.
  if (input[HONEYPOT_FIELD]) return respond({ ok: false, code: "rejected" }, 400);

  const { message, errors, isValid } = validateContact(input);
  if (!isValid) return respond({ ok: false, code: "invalid", errors }, 400);

  if (!rateLimiter.allow(clientAddress(request))) return respond({ ok: false, code: "rate_limited" }, 429);

  const result = await sendContactEmail(message);
  if (result.ok) return respond({ ok: true }, 200);
  return respond({ ok: false, code: result.reason }, result.reason === "not_configured" ? 503 : 502);
}

/** Browsers always send Origin with a POST, so another site's page cannot use this form. */
function isSameSite(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return URL.canParse(origin) && new URL(origin).host === host;
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_LENGTH) return null;
    const body: unknown = JSON.parse(text);
    return typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function clientAddress(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}
