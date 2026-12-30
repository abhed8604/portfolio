import type { ContactErrors } from "./validate";

/** What POST /api/contact answers with. */
export type ContactResponse =
  | { ok: true }
  | {
      ok: false;
      code: "invalid" | "rejected" | "rate_limited" | "not_configured" | "failed";
      errors?: ContactErrors;
    };

/** Hidden from people. Only bots that fill in every field will touch it. */
export const HONEYPOT_FIELD = "confirm_topic";
