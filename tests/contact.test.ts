import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HONEYPOT_FIELD } from "@/lib/contact/api";
import { renderContactEmail } from "@/lib/contact/email";
import { createRateLimiter } from "@/lib/contact/rate-limit";
import { validateContact } from "@/lib/contact/validate";

const valid = { name: "Asha Rao", email: "asha@example.com", message: "We are hiring a data analyst." };

describe("validateContact", () => {
  it("accepts and trims a complete message", () => {
    const result = validateContact({ ...valid, name: "  Asha Rao " });
    expect(result.isValid).toBe(true);
    expect(result.message.name).toBe("Asha Rao");
  });

  it("reports every missing field", () => {
    expect(Object.keys(validateContact({}).errors)).toEqual(["name", "email", "message"]);
  });

  it.each(["asha", "asha@example", "a b@example.com", "asha@example.com, other@example.com", "asha@example.com\nBcc: x@y.com"])(
    "rejects the address %j",
    (email) => expect(validateContact({ ...valid, email }).errors.email).toBeDefined(),
  );

  it("removes line breaks from names", () => {
    expect(validateContact({ ...valid, name: "Asha\r\nBcc: x@y.com" }).message.name).toBe("Asha Bcc: x@y.com");
  });

  it("copes with values that are not text", () => {
    expect(validateContact({ name: 1, email: {}, message: null }).isValid).toBe(false);
  });
});

describe("renderContactEmail", () => {
  it("escapes HTML from the visitor", () => {
    const { html, text } = renderContactEmail({ ...valid, message: "<script>alert(1)</script>" });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(text).toContain("<script>alert(1)</script>");
  });
});

describe("createRateLimiter", () => {
  it("blocks a key over its limit and lets it back in later", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect([limiter.allow("a", 0), limiter.allow("a", 1), limiter.allow("a", 2)]).toEqual([true, true, false]);
    expect(limiter.allow("b", 2)).toBe(true);
    expect(limiter.allow("a", 1500)).toBe(true);
  });
});

describe("POST /api/contact", () => {
  const fetchMock = vi.fn<typeof fetch>();
  let POST: (request: Request) => Promise<Response>;

  const post = (body: unknown, headers: Record<string, string> = {}) =>
    POST(
      new Request("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { host: "localhost:3000", ...headers },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );

  beforeEach(async () => {
    vi.resetModules(); // A fresh rate limiter for each test
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("CONTACT_TO_EMAIL", "owner@example.com");
    vi.stubEnv("CONTACT_FROM_EMAIL", "");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockReset().mockImplementation(async () => Response.json({ id: "email_1" }));
    ({ POST } = await import("@/app/api/contact/route"));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the message through Resend, with replies going to the visitor", async () => {
    const response = await post(valid);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://api.resend.com/emails");
    const sent = JSON.parse(String(init?.body));
    expect(sent).toMatchObject({
      from: "Portfolio Contact <onboarding@resend.dev>",
      to: ["owner@example.com"],
      reply_to: "asha@example.com",
      subject: "Portfolio message from Asha Rao",
    });
    expect(sent.text).toContain(valid.message);
  });

  it("uses the same idempotency key for the same message only", async () => {
    await post(valid);
    await post(valid);
    await post({ ...valid, message: "A different message entirely." });
    const keys = fetchMock.mock.calls.map(([, init]) => new Headers(init?.headers).get("Idempotency-Key"));
    expect(keys[0]).toMatch(/^contact\/[0-9a-f]{64}$/);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it.each([
    ["missing fields", {}, 400, "invalid"],
    ["broken JSON", "{", 400, "invalid"],
    ["an oversized body", { ...valid, message: "x".repeat(30_000) }, 400, "invalid"],
    ["a filled honeypot", { ...valid, [HONEYPOT_FIELD]: "spam" }, 400, "rejected"],
  ])("refuses %s without sending", async (_, body, status, code) => {
    const response = await post(body);
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ ok: false, code });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses posts from other sites", async () => {
    expect((await post(valid, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post(valid, { origin: "http://localhost:3000" })).status).toBe(200);
  });

  it("limits one visitor to five messages", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await post(valid, { "x-forwarded-for": "203.0.113.5" })).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    expect((await post(valid, { "x-forwarded-for": "203.0.113.6" })).status).toBe(200);
  });

  it("trims whitespace around Resend environment variables", async () => {
    vi.stubEnv("RESEND_API_KEY", "  re_trimmed  ");
    vi.stubEnv("CONTACT_TO_EMAIL", "  abhed10601@gmail.com  ");
    vi.stubEnv("CONTACT_FROM_EMAIL", "  Portfolio Contact <onboarding@resend.dev>  ");
    const response = await post(valid);
    expect(response.status).toBe(200);
    const [, init] = fetchMock.mock.calls[0];
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer re_trimmed");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      from: "Portfolio Contact <onboarding@resend.dev>",
      to: ["abhed10601@gmail.com"],
    });
  });

  it("never claims success when the key is missing or whitespace", async () => {
    vi.stubEnv("RESEND_API_KEY", "   ");
    const response = await post(valid);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, code: "not_configured" });
  });

  it("never claims success when Resend refuses or is unreachable", async () => {
    fetchMock.mockImplementationOnce(async () =>
      Response.json({ name: "validation_error", message: "You can only send testing emails", statusCode: 403 }, { status: 403 }),
    );
    expect((await post(valid)).status).toBe(502);
    fetchMock.mockRejectedValueOnce(new Error("network down"));
    expect((await post(valid)).status).toBe(502);
  });
});
