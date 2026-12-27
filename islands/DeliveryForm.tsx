"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  submitContact,
  submitNewsletter,
} from "../app/(site)/contact/actions.ts";
import { CONTACT } from "../components/content.ts";
import { track } from "./Tracking.tsx";

const ACTIONS = { contact: submitContact, newsletter: submitNewsletter };

interface Turnstile {
  render: (el: HTMLElement, options: { sitekey: string }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

const turnstileApi = () => (globalThis as { turnstile?: Turnstile }).turnstile;

export interface DeliveryFormProps {
  /** Which Server Action receives the form. */
  kind: keyof typeof ACTIONS;
  /** Event name fired on submit (islands/Tracking.tsx). */
  trackEvent: string;
  /** Cloudflare Turnstile public key; empty renders no widget. */
  siteKey?: string;
  /** Storybook specimen: submitting does nothing. */
  demo?: boolean;
  className?: string;
  /** Server-rendered fields and submit button. */
  children: ReactNode;
}

/**
 * The submit seam for the forms this site delivers itself (contact and
 * newsletter): posts to a Server Action with useActionState, swaps in the
 * confirmation on success, and keeps the typed values on failure beside a
 * link to the office inbox. Carries the hidden bot field. Without JS the form
 * posts back to the page.
 */
export default function DeliveryForm({
  kind,
  trackEvent,
  siteKey,
  demo,
  className,
  children,
}: DeliveryFormProps) {
  const [state, formAction, pending] = useActionState(ACTIONS[kind], null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string>(undefined);
  const sentRef = useRef<HTMLDivElement>(null);
  const sent = state?.status === "sent";

  useEffect(() => {
    if (!siteKey || sent) return;
    const render = () => {
      const api = turnstileApi();
      if (api && widgetRef.current && !widgetId.current) {
        widgetId.current = api.render(widgetRef.current, { sitekey: siteKey });
      }
    };
    let script = document.querySelector<HTMLScriptElement>("#cf-turnstile");
    if (!script) {
      script = Object.assign(document.createElement("script"), {
        id: "cf-turnstile",
        src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
      });
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    render();
    return () => {
      script.removeEventListener("load", render);
      if (widgetId.current) turnstileApi()?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [siteKey, sent]);

  useEffect(() => {
    // The confirmation is far shorter than the form it replaces.
    if (sent) sentRef.current?.focus();
    // A Turnstile token is good for one submission.
    else if (state && widgetId.current) turnstileApi()?.reset(widgetId.current);
  }, [state, sent]);

  // Submitting through onSubmit, not the action attribute, stops React from
  // resetting the fields when delivery fails.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (demo || pending) return;
    track(trackEvent);
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  };

  if (state && sent) {
    return (
      <div
        ref={sentRef}
        tabIndex={-1}
        role="status"
        className="mx-auto mt-8 w-full max-w-[684px] rounded border border-outline-variant bg-surface px-4 py-6 text-center text-base font-semibold leading-relaxed text-on-surface"
      >
        <p>{state.message}</p>
        {state.notice && (
          <p className="mt-3 font-normal">
            {state.notice}{" "}
            <a href={`mailto:${CONTACT.form.recipient}`} className="underline">
              {CONTACT.form.recipient}
            </a>
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      action={demo ? undefined : formAction}
      onSubmit={onSubmit}
      className={className}
    >
      <input
        type="text"
        name="company"
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      {children}
      {siteKey && <div ref={widgetRef} className="col-span-full" />}
      {pending && (
        <p role="status" className="col-span-full text-center font-semibold">
          {CONTACT.delivery.sending}
        </p>
      )}
      {state && !pending && (
        <div
          role="alert"
          className="col-span-full rounded border border-error/40 bg-error-container px-4 py-3 text-base leading-relaxed text-on-error-container"
        >
          <p>{state.message}</p>
          {state.mailto && (
            <a
              href={state.mailto}
              className="inline-flex min-h-12 items-center font-bold underline"
            >
              {CONTACT.form.recipient}
            </a>
          )}
        </div>
      )}
    </form>
  );
}
