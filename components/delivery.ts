// Server-side delivery of the contact form (Resend → office inbox) and the
// Carers Newsletter (Mailchimp). Kept out of the Server Actions so it unit
// tests with stand-in services. Without keys, or when a service refuses, the
// visitor gets the office address and never a false success. Nothing is stored
// or logged (donor PII).
import {
  subscribeToNewsletter,
  type MailchimpEnv,
} from "../utils/mailchimp.ts";
import { CONTACT } from "./content.ts";
import { composeMailto, composeSubject, formFields } from "./mailto.ts";

export interface DeliveryEnv extends MailchimpEnv {
  RESEND_API_KEY?: string;
  RESEND_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
}

export interface DeliveryContext {
  env: DeliveryEnv;
  fetchImpl?: typeof fetch;
  /** The visitor's address, passed to Turnstile. */
  remoteIp?: string | null;
}

/** What a delivery form re-renders with after a submit. */
export interface DeliveryState {
  status: "sent" | "error";
  message: string;
  /** A second line for a message that went through while its newsletter
   *  opt-in did not. */
  notice?: string;
  /** `mailto:` link to the office, carrying what the visitor typed. */
  mailto?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function read(form: FormData, name: string): string {
  return String(form.get(name) ?? "")
    .trim()
    .slice(0, 4000);
}

// The hidden "company" field: people never see it, form-filling bots fill it.
const isBot = (form: FormData) => read(form, "company") !== "";

function readPerson(form: FormData) {
  return {
    firstName: read(form, "first-name"),
    lastName: read(form, "last-name"),
    email: read(form, "email"),
  };
}

function personError(person: ReturnType<typeof readPerson>): string | null {
  if (!person.firstName || !person.lastName) return CONTACT.delivery.needName;
  if (!EMAIL_PATTERN.test(person.email)) return CONTACT.delivery.needEmail;
  return null;
}

async function passesTurnstile(
  token: string,
  { env, fetchImpl = fetch, remoteIp }: DeliveryContext,
): Promise<boolean> {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const res = await fetchImpl(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body, signal: AbortSignal.timeout(10_000) },
    );
    return ((await res.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

async function sendToOffice(
  form: FormData,
  { env, fetchImpl = fetch }: DeliveryContext,
): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  const { firstName, lastName, email } = readPerson(form);
  const phone = read(form, "phone");
  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.RESEND_FROM || "Favor Care website <info@favorcare.org>",
        to: CONTACT.form.recipient,
        reply_to: email,
        subject: `${CONTACT.form.subjectPrefix} — ${firstName} ${lastName}`,
        text: [
          `Name: ${firstName} ${lastName}`,
          `Email: ${email}`,
          ...(phone ? [`Phone: ${phone}`] : []),
          ...(form.get("newsletter") === "on"
            ? ["Also asked to subscribe to the Carers Newsletter."]
            : []),
          "",
          read(form, "message"),
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function contactMailto(form: FormData): string {
  return composeMailto({
    recipient: CONTACT.form.recipient,
    subject: composeSubject(
      {
        prefix: CONTACT.form.subjectPrefix,
        nameFields: ["first-name", "last-name"],
      },
      form,
    ),
    fields: formFields(form, CONTACT.form.labels, ["newsletter"]),
    note: read(form, "message"),
  });
}

/** Validate and email a contact-form submission to the office. */
export async function processContact(
  form: FormData,
  context: DeliveryContext,
): Promise<DeliveryState> {
  const copy = CONTACT.delivery;
  const sent: DeliveryState = { status: "sent", message: copy.sent };
  if (isBot(form)) return sent;

  const person = readPerson(form);
  const invalid =
    personError(person) ?? (read(form, "message") ? null : copy.needMessage);
  if (invalid) return { status: "error", message: invalid };

  const token = read(form, "cf-turnstile-response");
  const delivered =
    (await passesTurnstile(token, context)) &&
    (await sendToOffice(form, context));
  if (!delivered) {
    return {
      status: "error",
      message: copy.contactFailed,
      mailto: contactMailto(form),
    };
  }

  // The message is already with the office, so a failed opt-in is a notice.
  if (
    form.get("newsletter") === "on" &&
    !(await subscribeToNewsletter(person, context.env, context.fetchImpl))
  ) {
    return { ...sent, notice: copy.optInFailed };
  }
  return sent;
}

/** Validate a Carers Newsletter signup and hand it to Mailchimp. */
export async function processNewsletter(
  form: FormData,
  context: DeliveryContext,
): Promise<DeliveryState> {
  const copy = CONTACT.delivery;
  const sent: DeliveryState = { status: "sent", message: copy.subscribed };
  if (isBot(form)) return sent;

  const person = readPerson(form);
  const invalid = personError(person);
  if (invalid) return { status: "error", message: invalid };

  if (await subscribeToNewsletter(person, context.env, context.fetchImpl)) {
    return sent;
  }
  return {
    status: "error",
    message: copy.newsletterFailed,
    mailto: composeMailto({
      recipient: CONTACT.form.recipient,
      subject: composeSubject(
        {
          prefix: CONTACT.newsletter.subject,
          nameFields: ["first-name", "last-name"],
        },
        form,
      ),
      fields: formFields(
        form,
        Object.fromEntries(
          CONTACT.newsletter.fields.map((f) => [f.name, f.label]),
        ),
      ),
    }),
  };
}
