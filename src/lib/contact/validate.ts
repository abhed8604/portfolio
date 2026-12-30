export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

export type ContactField = keyof ContactMessage;
export type ContactErrors = Partial<Record<ContactField, string>>;

export const LIMITS = { name: 100, email: 254, message: 5000 } as const;
export const MIN_MESSAGE = 10;

// Deliberately loose: something@something.something. Only a real reply can prove an address.
const EMAIL = /^[^\s@<>"(),;:\\[\]]+@[^\s@<>"(),;:\\[\]]+\.[^\s@<>"(),;:\\[\].]{2,}$/;

const asText = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Checks a contact form submission. Used by the form in the browser and again on the server. */
export function validateContact(input: Partial<Record<ContactField, unknown>>): {
  message: ContactMessage;
  errors: ContactErrors;
  isValid: boolean;
} {
  const message: ContactMessage = {
    // Line breaks in a name or address could tamper with the email's headers.
    name: asText(input.name).replace(/\s+/g, " "),
    email: asText(input.email),
    message: asText(input.message),
  };
  const errors: ContactErrors = {};

  if (!message.name) errors.name = "Add your name";
  else if (message.name.length > LIMITS.name) errors.name = `Keep your name under ${LIMITS.name} characters`;

  if (!message.email) errors.email = "Add your email so I can reply";
  else if (message.email.length > LIMITS.email || !EMAIL.test(message.email)) {
    errors.email = "Check this address. It should look like name@example.com";
  }

  if (!message.message) errors.message = "Write a message";
  else if (message.message.length < MIN_MESSAGE) errors.message = "Add a little more detail";
  else if (message.message.length > LIMITS.message) {
    errors.message = `Shorten this to ${LIMITS.message.toLocaleString("en")} characters or fewer`;
  }

  return { message, errors, isValid: Object.keys(errors).length === 0 };
}
