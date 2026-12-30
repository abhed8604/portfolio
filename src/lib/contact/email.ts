import type { ContactMessage } from "./validate";

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] as string,
  );

/**
 * Builds the email that lands in the inbox. The output depends only on the
 * message, because Resend rejects a repeated idempotency key with new content.
 */
export function renderContactEmail({ name, email, message }: ContactMessage) {
  const safe = { name: escapeHtml(name), email: escapeHtml(email), message: escapeHtml(message) };
  return {
    subject: `Portfolio message from ${name}`,
    text: `${message}\n\nFrom ${name} <${email}>\nSent from the contact form on your portfolio. Reply to this email to answer.`,
    html: `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#ffb71b;font-family:Helvetica,Arial,sans-serif;color:#1b1233">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto">
      <tr>
        <td style="padding:28px;background:#ffffff;border-radius:12px">
          <h1 style="margin:0 0 4px;font-size:22px;line-height:1.3">${safe.name}</h1>
          <p style="margin:0 0 20px;font-size:15px"><a href="mailto:${safe.email}" style="color:#2747e0">${safe.email}</a></p>
          <p style="margin:0;font-size:16px;line-height:1.6;white-space:pre-wrap">${safe.message}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px;font-size:13px">Sent from the contact form on your portfolio. Reply to this email to answer.</td>
      </tr>
    </table>
  </body>
</html>`,
  };
}
