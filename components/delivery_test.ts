// Intent: the contact form and newsletter are delivered by the server, and
// whenever they cannot be (no keys, a refusal, an outage) the visitor gets the
// office address instead of a false success.
import { test } from "vitest";
import { deepStrictEqual, ok, strictEqual } from "node:assert/strict";
import { standInFetch, type Answer } from "../utils/standin_fetch.ts";
import { CONTACT } from "./content.ts";
import { processContact, processNewsletter } from "./delivery.ts";

const ENV = {
  RESEND_API_KEY: "re_standin",
  MAILCHIMP_API_KEY: "0123456789abcdef-us21",
  MAILCHIMP_AUDIENCE_ID: "a1b2c3d4e5",
};
const SENT: Answer = [200, { id: "49a3999c-0ce1-4ea6-ab68-afcd6dc2e794" }];
const BAD_KEY: Answer = [
  401,
  { statusCode: 401, name: "validation_error", message: "API key is invalid" },
];

function form(overrides: Record<string, string> = {}): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries({
    "first-name": "Maria",
    "last-name": "Cruz",
    email: "maria@example.com",
    phone: "0917 000 0000",
    message: "I'd like to help with the clinic.",
    company: "",
    ...overrides,
  })) {
    data.append(name, value);
  }
  return data;
}

test("a contact message is emailed to the office", async () => {
  const service = standInFetch(SENT);
  const state = await processContact(form(), { env: ENV, ...service });
  deepStrictEqual(state, { status: "sent", message: CONTACT.delivery.sent });
  const [request] = service.requests;
  strictEqual(request.url, "https://api.resend.com/emails");
  strictEqual(request.headers.Authorization, "Bearer re_standin");
  deepStrictEqual(JSON.parse(request.body), {
    from: "Favor Care website <info@favorcare.org>",
    to: "info@favorcare.org",
    reply_to: "maria@example.com",
    subject: "Website contact — Maria Cruz",
    text: "Name: Maria Cruz\nEmail: maria@example.com\nPhone: 0917 000 0000\n\nI'd like to help with the clinic.",
  });
});

for (const [name, env, answers] of [
  ["without a Resend key", {}, []],
  ["when Resend refuses the key", ENV, [BAD_KEY]],
  ["when Resend cannot be reached", ENV, ["offline"]],
] as const) {
  test(`${name}, the visitor gets the office address`, async () => {
    const service = standInFetch(...(answers as readonly Answer[]));
    const state = await processContact(form(), { env, ...service });
    strictEqual(state.status, "error");
    strictEqual(state.message, CONTACT.delivery.contactFailed);
    const mailto = state.mailto ?? "";
    ok(mailto.startsWith("mailto:info@favorcare.org?"));
    // What they typed is not lost.
    ok(decodeURIComponent(mailto).includes("help with the clinic"));
    strictEqual(service.requests.length, answers.length);
  });
}

test("an incomplete message is refused and nothing is sent", async () => {
  for (const [overrides, error] of [
    [{ "last-name": " " }, CONTACT.delivery.needName],
    [{ email: "maria@example" }, CONTACT.delivery.needEmail],
    [{ message: "" }, CONTACT.delivery.needMessage],
  ] as const) {
    const service = standInFetch();
    const state = await processContact(form(overrides), {
      env: ENV,
      ...service,
    });
    deepStrictEqual(state, { status: "error", message: error });
    strictEqual(service.requests.length, 0);
  }
});

test("the newsletter opt-in subscribes after the message is sent", async () => {
  const service = standInFetch(SENT, [200, { status: "pending" }]);
  const state = await processContact(form({ newsletter: "on" }), {
    env: ENV,
    ...service,
  });
  deepStrictEqual(state, { status: "sent", message: CONTACT.delivery.sent });
  ok(service.requests[0].body.includes("Also asked to subscribe"));
  ok(service.requests[1].url.startsWith("https://us21.api.mailchimp.com/"));
});

test("a failed opt-in is told apart from the sent message", async () => {
  const service = standInFetch(SENT, [401, { title: "API Key Invalid" }]);
  const state = await processContact(form({ newsletter: "on" }), {
    env: ENV,
    ...service,
  });
  deepStrictEqual(state, {
    status: "sent",
    message: CONTACT.delivery.sent,
    notice: CONTACT.delivery.optInFailed,
  });
});

test("a filled bot field sends nothing", async () => {
  const service = standInFetch();
  for (const process of [processContact, processNewsletter]) {
    const state = await process(form({ company: "Acme" }), {
      env: ENV,
      ...service,
    });
    strictEqual(state.status, "sent");
  }
  strictEqual(service.requests.length, 0);
});

test("with a Turnstile secret, only a verified visitor is delivered", async () => {
  const env = { ...ENV, TURNSTILE_SECRET_KEY: "standin-secret" };
  const token = { "cf-turnstile-response": "token" };

  const passed = standInFetch([200, { success: true }], SENT);
  const state = await processContact(form(token), {
    env,
    remoteIp: "203.0.113.7",
    ...passed,
  });
  strictEqual(state.status, "sent");
  deepStrictEqual(
    Object.fromEntries(new URLSearchParams(passed.requests[0].body)),
    {
      secret: "standin-secret",
      response: "token",
      remoteip: "203.0.113.7",
    },
  );

  for (const [fields, answers] of [
    [{}, []],
    [token, [[200, { success: false }]]],
    [token, ["offline"]],
  ] as const) {
    const service = standInFetch(...(answers as unknown as Answer[]));
    const refused = await processContact(form(fields), { env, ...service });
    strictEqual(refused.status, "error");
    ok(refused.mailto);
    // The message never reaches Resend.
    strictEqual(service.requests.length, answers.length);
  }
});

test("a newsletter signup goes to Mailchimp", async () => {
  const service = standInFetch([200, { status: "pending" }]);
  const state = await processNewsletter(form(), { env: ENV, ...service });
  deepStrictEqual(state, {
    status: "sent",
    message: CONTACT.delivery.subscribed,
  });
});

for (const [name, env, answers] of [
  ["without Mailchimp keys", {}, []],
  [
    "when Mailchimp refuses the key",
    ENV,
    [[401, { title: "API Key Invalid" }]],
  ],
] as const) {
  test(`${name}, the signup is not reported as done`, async () => {
    const service = standInFetch(...(answers as unknown as Answer[]));
    const state = await processNewsletter(form(), { env, ...service });
    strictEqual(state.status, "error");
    strictEqual(state.message, CONTACT.delivery.newsletterFailed);
    ok(state.mailto?.startsWith("mailto:info@favorcare.org?"));
  });
}
