// Carers Newsletter subscription through the Mailchimp API, with the same
// double opt-in the WordPress plugin used: members are added as "pending" and
// Mailchimp sends the confirmation email. Nothing is logged (donor PII).
import { createHash } from "node:crypto";

export interface SubscribeFields {
  email: string;
  firstName: string;
  lastName: string;
}

export interface MailchimpEnv {
  MAILCHIMP_API_KEY?: string;
  MAILCHIMP_AUDIENCE_ID?: string;
  // Lets `process.env` be passed as is.
  [name: string]: string | undefined;
}

/**
 * The audience's members URL, or null without usable credentials. The
 * datacenter is the API key's suffix ("…-us21").
 */
export function membersUrl(env: MailchimpEnv): string | null {
  const dc = env.MAILCHIMP_API_KEY?.split("-")[1];
  if (!dc || !/^[a-z]{1,4}\d+$/.test(dc) || !env.MAILCHIMP_AUDIENCE_ID) {
    return null;
  }
  return `https://${dc}.api.mailchimp.com/3.0/lists/${env.MAILCHIMP_AUDIENCE_ID}/members`;
}

/**
 * True only when Mailchimp accepted the signup, or already holds the address
 * as subscribed or awaiting its confirmation. A wrong key, a refused address,
 * an unsubscribed or cleaned member, an outage and missing credentials are all
 * false. Never throws.
 */
export async function subscribeToNewsletter(
  { email, firstName, lastName }: SubscribeFields,
  env: MailchimpEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const url = membersUrl(env);
  if (!url) return false;
  const headers = {
    Authorization: `Basic ${btoa(`favorcare:${env.MAILCHIMP_API_KEY}`)}`,
    "Content-Type": "application/json",
  };
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email_address: email,
        status: "pending",
        merge_fields: { FNAME: firstName, LNAME: lastName },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return true;
    const problem = (await res.json()) as { title?: string };
    if (res.status !== 400 || problem.title !== "Member Exists") return false;

    // "Member Exists" also covers people who unsubscribed, so ask which.
    const hash = createHash("md5").update(email.toLowerCase()).digest("hex");
    const member = await fetchImpl(`${url}/${hash}?fields=status`, {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
    if (!member.ok) return false;
    const { status } = (await member.json()) as { status?: string };
    return status === "subscribed" || status === "pending";
  } catch {
    return false;
  }
}
