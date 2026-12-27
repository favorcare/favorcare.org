// Intent: a newsletter signup reports success only when Mailchimp accepted it
// or the person is already subscribed. The old module reported success on
// every 4xx answer, a wrong API key included. Response bodies follow
// Mailchimp's error format.
import { test } from "vitest";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { subscribeToNewsletter } from "./mailchimp.ts";
import { standInFetch, type Answer } from "./standin_fetch.ts";

const ENV = {
  MAILCHIMP_API_KEY: "0123456789abcdef-us21",
  MAILCHIMP_AUDIENCE_ID: "a1b2c3d4e5",
};
const PERSON = {
  email: "Maria.Cruz@example.com",
  firstName: "Maria",
  lastName: "Cruz",
};
const MEMBERS = "https://us21.api.mailchimp.com/3.0/lists/a1b2c3d4e5/members";

const problem = (status: number, title: string): Answer => [
  status,
  { title, status, detail: "…" },
];
const EXISTS = problem(400, "Member Exists");

async function outcome(...answers: Answer[]) {
  const service = standInFetch(...answers);
  const ok = await subscribeToNewsletter(PERSON, ENV, service.fetchImpl);
  return { ok, requests: service.requests };
}

test("an accepted signup asks for double opt-in and succeeds", async () => {
  const { ok, requests } = await outcome([200, { status: "pending" }]);
  strictEqual(ok, true);
  strictEqual(requests[0].url, MEMBERS);
  strictEqual(requests[0].method, "POST");
  deepStrictEqual(JSON.parse(requests[0].body), {
    email_address: "Maria.Cruz@example.com",
    status: "pending",
    merge_fields: { FNAME: "Maria", LNAME: "Cruz" },
  });
});

for (const status of ["subscribed", "pending"]) {
  test(`an existing member who is ${status} succeeds`, async () => {
    const { ok, requests } = await outcome(EXISTS, [200, { status }]);
    strictEqual(ok, true);
    // md5 of "maria.cruz@example.com".
    strictEqual(
      requests[1].url,
      `${MEMBERS}/038c894d6b6616276325fa869abf560a?fields=status`,
    );
  });
}

for (const status of ["unsubscribed", "cleaned", "archived"]) {
  test(`an existing member who is ${status} is not a success`, async () => {
    strictEqual((await outcome(EXISTS, [200, { status }])).ok, false);
  });
}

const REFUSALS: [string, Answer][] = [
  ["a wrong API key", problem(401, "API Key Invalid")],
  ["a disabled key", problem(403, "Forbidden")],
  ["a wrong audience", problem(404, "Resource Not Found")],
  ["a refused address", problem(400, "Invalid Resource")],
  ["rate limiting", problem(429, "Too Many Requests")],
  ["a server error", problem(500, "Internal Server Error")],
  ["no connection", "offline"],
];
for (const [name, answer] of REFUSALS) {
  test(`${name} is not a success`, async () => {
    strictEqual((await outcome(answer)).ok, false);
  });
}

test("without both settings nothing is sent", async () => {
  for (const env of [
    {},
    { MAILCHIMP_API_KEY: ENV.MAILCHIMP_API_KEY },
    { MAILCHIMP_AUDIENCE_ID: ENV.MAILCHIMP_AUDIENCE_ID },
    { ...ENV, MAILCHIMP_API_KEY: "key-without-datacenter" },
  ]) {
    const service = standInFetch();
    strictEqual(
      await subscribeToNewsletter(PERSON, env, service.fetchImpl),
      false,
    );
    strictEqual(service.requests.length, 0);
  }
});
