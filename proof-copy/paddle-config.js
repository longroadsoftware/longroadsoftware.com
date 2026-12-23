/* Paddle checkout and the licence service for Proof Copy, on longroadsoftware.com.
 *
 * Environment: production, unless the page URL carries ?sandbox=1 (as on mediaflowswift.com).
 * THE SWITCH: LIVE below. false = not on sale: an ordinary visitor sees no buy button and no
 * sandbox checkout; only a page opened with ?sandbox=1 offers the sandbox (test cards only), for testing.
 * true = real purchases at the live price, once a notarized download is published (buy.js checks).
 *
 * Client-side tokens are public by design (they can only open checkouts and preview prices).
 * They are the same tokens mediaflowswift.com/paddle-config.js publishes: one Paddle account sells both apps.
 * The API key stays in the licence service and is never on this site.
 * Sandbox and live are separate accounts, so ids from one never work in the other.
 */
window.ProofCopyPaddle = (function () {
  var LIVE = false;

  var environments = {
    sandbox: {
      token: "test_d722e70ada0734b95ca60bcd10d",
      licenceService: "https://mediaflow-licence.mediaflow-licence.workers.dev",
      price: "pri_01m6m4gaczsgehjd7ja2pgp6ht"   // product pro_01m6m4ga3n351t4x1jy9f7768g
    },
    production: {
      token: "live_f5b3acbcf166c01adb719e99b9a",
      licenceService: "https://mediaflow-licence-production.mediaflow-licence.workers.dev",
      price: "pri_01m6m4gb5et9a06fzgw8kmp6jf"   // product pro_01m6m4gavcwxncq40nc541hhzw
    }
  };

  function isSandbox() {
    return new URLSearchParams(window.location.search).get("sandbox") === "1";
  }

  /** Whether this page may offer the buy button at all: live, or an explicit sandbox test. */
  function offered() {
    return LIVE || isSandbox();
  }

  function environmentName() {
    return isSandbox() ? "sandbox" : "production";
  }

  function environment() {
    return environments[environmentName()];
  }

  /** Why this environment cannot sell, or null when it is complete. */
  function missing() {
    var env = environment();
    if (!env.token) return "no client token for " + environmentName();
    if (!env.price) return "no " + environmentName() + " price id";
    return null;
  }

  /** The page Paddle's buyer lands on, carrying the transaction number (and ?sandbox=1 for a sandbox purchase). */
  function thanksUrl(transactionId) {
    var url = new URL("/proof-copy/thanks.html", window.location.origin);
    if (isSandbox()) url.searchParams.set("sandbox", "1");
    if (transactionId) url.searchParams.set("_ptxn", transactionId);
    return url.toString();
  }

  return { live: LIVE, offered: offered, isSandbox: isSandbox, environmentName: environmentName, environment: environment, missing: missing, thanksUrl: thanksUrl };
})();
