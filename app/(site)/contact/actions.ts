"use server";

import { headers } from "next/headers";
import {
  processContact,
  processNewsletter,
} from "../../../components/delivery.ts";
import type { DeliveryState } from "../../../components/delivery.ts";

/** The contact form's Server Action (home page and /contact). */
export async function submitContact(
  _prev: DeliveryState | null,
  form: FormData,
): Promise<DeliveryState> {
  return processContact(form, {
    env: process.env,
    remoteIp: (await headers()).get("cf-connecting-ip"),
  });
}

/** The Carers Newsletter form's Server Action. */
export async function submitNewsletter(
  _prev: DeliveryState | null,
  form: FormData,
): Promise<DeliveryState> {
  return processNewsletter(form, { env: process.env });
}
