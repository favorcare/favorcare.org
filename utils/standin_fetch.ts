// Test stand-in for Resend, Mailchimp and Turnstile: answers each request in
// turn and records what was sent, so no test reaches a real service.

export interface SentRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

/** An answer (status and JSON body), or "offline" for a failed request. */
export type Answer = [status: number, body: unknown] | "offline";

export function standInFetch(...answers: Answer[]) {
  const requests: SentRequest[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    requests.push({
      method: init?.method ?? "GET",
      url: String(input),
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: String(init?.body ?? ""),
    });
    const answer = answers.shift();
    if (!answer) throw new Error(`unexpected request to ${String(input)}`);
    if (answer === "offline") throw new TypeError("fetch failed");
    return Response.json(answer[1], { status: answer[0] });
  };
  return { fetchImpl, requests };
}
