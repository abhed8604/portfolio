"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { site } from "@/content/site";
import { HONEYPOT_FIELD, type ContactResponse } from "@/lib/contact/api";
import { LIMITS, validateContact, type ContactErrors, type ContactField, type ContactMessage } from "@/lib/contact/validate";
import { EMPTY_DRAFT, updateStage } from "@/stage/stage-state";
import styles from "./contact-form.module.css";

type Status = "editing" | "sending" | "sent" | "failed";
type FailureCode = Extract<ContactResponse, { ok: false }>["code"] | "offline";

const EMPTY: ContactMessage = { name: "", email: "", message: "" };
const FIELDS: ContactField[] = ["name", "email", "message"];
const TIMEOUT_MS = 20_000;
/** Lengths at which each part of the 3D postcard is full. */
const FULL_CARD = { name: 14, email: 20, message: 160 };

const FAILURES: Record<FailureCode, string> = {
  invalid: "Your message wasn’t sent. Check the fields above and try again.",
  rejected: "Your message wasn’t sent. It’s still here, so you can email it to me instead.",
  rate_limited: "That’s a few messages in a row. Wait ten minutes, or email this one to me instead.",
  not_configured: "The form can’t send right now. Your message is still here, so you can email it to me instead.",
  failed: "Your message wasn’t sent. It’s still here, so try again or email it to me instead.",
  offline: "I couldn’t reach the server. Check your connection, then try again.",
};

async function postMessage(message: ContactMessage, honeypot: string): Promise<ContactResponse | { ok: false; code: "offline" }> {
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...message, [HONEYPOT_FIELD]: honeypot }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return (await response.json()) as ContactResponse;
  } catch {
    return { ok: false, code: "offline" };
  }
}

export function ContactForm() {
  const id = useId();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>("editing");
  const [failure, setFailure] = useState<FailureCode>("failed");
  const honeypot = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const sentHeading = useRef<HTMLHeadingElement>(null);
  const statusLine = useRef<HTMLParagraphElement>(null);
  const isReturning = useRef(false);
  /** Kept after sending, so the page does not jump when the form goes away. */
  const [formHeight, setFormHeight] = useState(0);

  // The 3D postcard fills in along with the form.
  useEffect(() => {
    updateStage({
      draft: {
        name: Math.min(1, values.name.length / FULL_CARD.name),
        email: Math.min(1, values.email.length / FULL_CARD.email),
        message: Math.min(1, values.message.length / FULL_CARD.message),
        ready: validateContact(values).isValid,
      },
    });
  }, [values]);

  // The postcard waits at the slot while sending, and only drops in once the email is really sent.
  useEffect(() => {
    updateStage({ mail: status === "sending" || status === "sent" ? status : "writing" });
    if (status === "sent") sentHeading.current?.focus({ preventScroll: true });
    if (status === "failed") statusLine.current?.scrollIntoView({ block: "nearest" });
    if (status === "editing" && isReturning.current) {
      isReturning.current = false;
      form.current?.querySelector("input")?.focus({ preventScroll: true });
    }
  }, [status]);

  useEffect(() => () => updateStage({ mail: "writing", draft: EMPTY_DRAFT }), []);

  const change = (field: ContactField, value: string) => {
    const next = { ...values, [field]: value };
    setValues(next);
    // Clear an error as soon as it is fixed, but don’t raise new ones mid-word.
    if (errors[field]) setErrors({ ...errors, [field]: validateContact(next).errors[field] });
  };

  const showErrors = (found: ContactErrors) => {
    setErrors(found);
    const first = FIELDS.find((field) => found[field]);
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (status === "sending") return;
    const checked = validateContact(values);
    if (!checked.isValid) {
      setStatus("editing");
      showErrors(checked.errors);
      return;
    }
    setErrors({});
    setFormHeight(form.current?.offsetHeight ?? 0);
    setStatus("sending");
    // On a phone the letter box is above the form. Bring it into view to watch the card go.
    if (window.matchMedia("(max-width: 859px)").matches) {
      (document.activeElement as HTMLElement | null)?.blur();
      form.current?.closest("section")?.scrollIntoView();
    }
    const response = await postMessage(checked.message, honeypot.current?.value ?? "");
    if (response.ok) {
      setStatus("sent");
      return;
    }
    setFailure(response.code);
    setStatus("failed");
    if ("errors" in response && response.errors) showErrors(response.errors);
  };

  const writeAnother = () => {
    isReturning.current = true;
    setValues({ ...values, message: "" });
    setStatus("editing");
  };

  if (status === "sent") {
    return (
      <div className={styles.sent} style={{ minHeight: formHeight }}>
        <h3 ref={sentHeading} tabIndex={-1}>
          Message sent
        </h3>
        <p className="lead">It’s on its way to my inbox. I’ll reply to {values.email.trim()}.</p>
        <div className="row">
          <button className="button" type="button" onClick={writeAnother}>
            Write another message
          </button>
        </div>
      </div>
    );
  }

  const isSending = status === "sending";
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(`Message from ${values.name.trim() || "your portfolio"}`)}&body=${encodeURIComponent(values.message)}`;
  const fieldProps = (field: ContactField) => ({
    id: `${id}-${field}`,
    name: field,
    value: values[field],
    readOnly: isSending,
    required: true,
    maxLength: LIMITS[field],
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
    onChange: (event: { target: { value: string } }) => change(field, event.target.value),
  });
  const errorText = (field: ContactField) =>
    errors[field] && (
      <span className={styles.error} id={`${id}-${field}-error`}>
        {errors[field]}
      </span>
    );

  return (
    <form ref={form} className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.field}>
        <label htmlFor={`${id}-name`}>Your name</label>
        <input {...fieldProps("name")} type="text" autoComplete="name" />
        {errorText("name")}
      </div>
      <div className={styles.field}>
        <label htmlFor={`${id}-email`}>Your email</label>
        <input {...fieldProps("email")} type="email" inputMode="email" autoComplete="email" spellCheck={false} />
        {errorText("email")}
      </div>
      <div className={`${styles.field} ${styles.wide}`}>
        <label htmlFor={`${id}-message`}>Message</label>
        <textarea {...fieldProps("message")} rows={5} />
        {errorText("message")}
      </div>
      <div className={styles.trap} aria-hidden="true">
        <label htmlFor={`${id}-trap`}>Leave this empty</label>
        <input ref={honeypot} id={`${id}-trap`} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className={`${styles.wide} ${styles.actions}`}>
        <button className="button" type="submit" aria-disabled={isSending}>
          {isSending ? "Sending…" : "Send message"}
        </button>
        <p ref={statusLine} className={styles.status} role="status">
          {status === "failed" && (
            <>
              {FAILURES[failure]} <a href={mailto}>Open it in your email app</a>
            </>
          )}
        </p>
      </div>
    </form>
  );
}
