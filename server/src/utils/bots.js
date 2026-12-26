// Is this request from a program and not from a person? Search engines, page testers and scripts say
// so in their User-Agent. A real browser always sends one, so a request without it is a program too.
// Not in the list: "Cubot" (a phone brand), WhatsApp and Viber (people open links inside them).
const KNOWN_BOTS =
  /(?<!cu)bot\b|crawler|spider|slurp|facebookexternalhit|meta-external|embedly|link preview|headless|lighthouse|pagespeed|pingdom|uptime|curl\/|wget|python|java\/|okhttp|axios|undici|go-http|postman|insomnia|^node\b|node-fetch/i;

export const isKnownBot = (userAgent) => !userAgent || KNOWN_BOTS.test(userAgent);
