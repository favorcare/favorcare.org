import DeliveryForm from "../islands/DeliveryForm.tsx";
import { Button } from "./Button.tsx";
import { FormField } from "./FormField.tsx";
import { InputField } from "./InputField.tsx";
import { TextareaField } from "./TextareaField.tsx";

export interface ContactFormProps {
  /** `home` is the yellow-card form; `contact` is the contact page's. */
  page?: "home" | "contact";
  /** Home variant only: adds the newsletter opt-in checkbox. */
  newsletter?: boolean;
  /** Storybook specimen: submitting does nothing. */
  demo?: boolean;
}

/**
 * The contact form, cloned from the WP form, on `DeliveryForm` (the
 * server emails the typed fields to Favor Care's inbox).
 *  - `home`: two columns from sm, "LEAVE US A MESSAGE!" label, outlined
 *    SEND pill (the home page's yellow-card form); `newsletter` adds the
 *    opt-in checkbox.
 *  - `contact`: single-column 684px form with WP's exact labels and
 *    placeholders (FIRST NAME / LAST NAME / EMAIL / PHONE / MESSAGE) and a
 *    black SEND pill. WP's phone field carries the placeholder "Email"; the
 *    hint here says "Phone" instead. Accessibility over fidelity: fields are
 *    the 48px `InputField` (WP measures 40px).
 */
export function ContactForm({
  page = "home",
  newsletter = false,
  demo,
}: ContactFormProps) {
  const delivery = {
    kind: "contact" as const,
    trackEvent: "contact_submit",
    siteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    demo,
  };

  if (page === "contact") {
    return (
      <DeliveryForm
        {...delivery}
        className="mx-auto flex w-full max-w-[684px] flex-col gap-[18px]"
      >
        <FormField label="FIRST NAME" labelMobile="FIRST NAME*">
          <InputField
            name="first-name"
            placeholder="First Name*"
            required
            ariaLabel="First name"
            className="w-full"
          />
        </FormField>
        <FormField label="LAST NAME" labelMobile="LAST NAME*">
          <InputField
            name="last-name"
            placeholder="Last Name*"
            required
            ariaLabel="Last name"
            className="w-full"
          />
        </FormField>
        <FormField label="EMAIL" labelMobile="EMAIL*">
          <InputField
            type="email"
            name="email"
            placeholder="Email*"
            required
            ariaLabel="Email"
            className="w-full"
          />
        </FormField>
        <FormField label="PHONE">
          <InputField
            type="tel"
            name="phone"
            placeholder="Phone"
            ariaLabel="Phone"
            className="w-full"
          />
        </FormField>
        <FormField label="MESSAGE" labelMobile="MESSAGE*">
          <TextareaField
            name="message"
            placeholder="Message*"
            required
            ariaLabel="Message"
            rows={3}
            className="h-24 w-full resize-none"
          />
        </FormField>
        <div className="mt-1.5 flex justify-center">
          <Button type="submit" variant="black" size="form">
            SEND
          </Button>
        </div>
      </DeliveryForm>
    );
  }

  return (
    <DeliveryForm {...delivery} className="grid gap-4 sm:grid-cols-2">
      <FormField label="FIRST NAME">
        <InputField
          name="first-name"
          placeholder="FIRST NAME"
          required
          ariaLabel="First name"
          className="w-full"
        />
      </FormField>
      <FormField label="LAST NAME">
        <InputField
          name="last-name"
          placeholder="LAST NAME"
          required
          ariaLabel="Last name"
          className="w-full"
        />
      </FormField>
      <FormField label="EMAIL">
        <InputField
          type="email"
          name="email"
          placeholder="EMAIL"
          required
          ariaLabel="Email"
          className="w-full"
        />
      </FormField>
      <FormField label="PHONE">
        <InputField
          type="tel"
          name="phone"
          placeholder="PHONE"
          ariaLabel="Phone"
          className="w-full"
        />
      </FormField>
      {newsletter && (
        <div className="sm:col-span-2">
          <label className="flex min-h-12 items-center gap-3 text-sm font-semibold text-black">
            <input
              type="checkbox"
              name="newsletter"
              className="h-5 w-5 accent-primary"
            />
            <span className="lg:hidden">
              SUBSCRIBE TO OUR WEEKLY EMAIL NEWSLETTER!
            </span>
            <span className="hidden lg:inline">
              SUBSCRIBE TO OUR MONTHLY EMAIL NEWSLETTER!
            </span>
          </label>
        </div>
      )}
      <FormField label="LEAVE US A MESSAGE!" className="sm:col-span-2">
        <TextareaField
          name="message"
          placeholder="LEAVE US A MESSAGE!"
          required
          ariaLabel="Message"
          rows={6}
          className="w-full"
        />
      </FormField>
      <div className="sm:col-span-2">
        <Button type="submit" variant="outline-primary" size="form">
          SEND
        </Button>
      </div>
    </DeliveryForm>
  );
}

export default ContactForm;
