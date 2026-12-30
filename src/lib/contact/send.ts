import { createHash } from "node:crypto";
import { Resend } from "resend";
import { site } from "@/content/site";
import { renderContactEmail } from "./email";
import type { ContactMessage } from "./validate";

export type SendResult = { ok: true } | { ok: false; reason: "not_configured" | "failed" };

/** Works without a verified domain, but only delivers to the Resend account's own address. */
const DEFAULT_FROM = "Portfolio Contact <onboarding@resend.dev>";

export async function sendContactEmail(message: ContactMessage): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.error("[contact] RESEND_API_KEY is not set, so the message was not sent. See .env.example.");
    return { ok: false, reason: "not_configured" };
  }

  const to = process.env.CONTACT_TO_EMAIL?.trim() || site.email;
  const from = process.env.CONTACT_FROM_EMAIL?.trim() || DEFAULT_FROM;
  // The same message sent twice (a double click, a retry after a timeout) arrives once.
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([to, from, message.name, message.email, message.message]))
    .digest("hex");

  try {
    const { error } = await new Resend(apiKey).emails.send(
      { from, to: [to], replyTo: message.email, ...renderContactEmail(message) },
      { idempotencyKey: `contact/${fingerprint}` },
    );
    if (!error) return { ok: true };
    console.error(`[contact] Resend refused the email: ${error.name}: ${error.message}`);
  } catch (error) {
    console.error("[contact] Could not reach Resend.", error);
  }
  return { ok: false, reason: "failed" };
}
