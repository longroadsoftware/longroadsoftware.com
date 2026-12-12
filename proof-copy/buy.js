/* The Proof Copy buy button: opens Paddle's overlay checkout for the one Proof Copy price.
 * Reads paddle-config.js and download.js (load both first). The price on the page is written in the HTML;
 * Paddle's checkout shows the buyer's own currency and any tax itself. Nothing is calculated here.
 * The page's HTML says Proof Copy is not on sale yet. Only when buying is really open does this script
 * swap that wording for the buy state (data-proofcopy-presale / data-proofcopy-onsale) and load Paddle:
 * the switch is live (or ?sandbox=1), and, for real purchases, a notarized download is published.
 * Nobody reads "on sale" while they cannot buy, and nobody pays for an app they cannot get. */
(function () {
  var cfg = window.ProofCopyPaddle;
  var notice = document.getElementById("buy-notice");
  var buttons = document.querySelectorAll("[data-paddle-buy='proofcopy']");
  var buyLinks = document.querySelectorAll("[data-proofcopy-buy-link]");
  var PADDLE_JS = "https://cdn.paddle.com/paddle/v2/paddle.js";

  function say(text) {
    notice.textContent = text;
    notice.hidden = !text;
  }

  function refuse(reason) {
    say("Buying is not available right now (" + reason + "). Email support@mediaflowswift.com and we will sort it out.");
    buttons.forEach(function (b) { b.disabled = true; });
  }

  function theme() {
    var chosen = document.documentElement.getAttribute("data-theme");   // the site's light/dark switch (theme.js)
    if (chosen === "light" || chosen === "dark") return chosen;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function open() {
    // No successUrl: Paddle does not add the transaction number to it, and the thank-you page needs it.
    // The checkout.completed event below carries the number, and we go to the thank-you page ourselves.
    Paddle.Checkout.open({
      items: [{ priceId: cfg.environment().price, quantity: 1 }],
      settings: { displayMode: "overlay", variant: "one-page", theme: theme(), showAddDiscounts: true }
    });
  }

  function show(items) {
    items.forEach(function (el) { el.hidden = false; });
  }

  /** Swap the "not on sale yet" wording for the price, the Buy section and the hero's buy link. */
  function openShop() {
    document.querySelectorAll("[data-proofcopy-presale]").forEach(function (el) { el.hidden = true; });
    show(document.querySelectorAll("[data-proofcopy-onsale]"));
    show(buyLinks);
  }

  /** Paddle's script, loaded only when a checkout can open, so Paddle sees no visit otherwise. */
  function loadPaddle() {
    return new Promise(function (resolve) {
      if (window.Paddle) return resolve();
      var script = document.createElement("script");
      script.src = PADDLE_JS;
      script.onload = script.onerror = function () { resolve(); };
      document.head.appendChild(script);
    });
  }

  function start() {
    show(buttons);
    var missing = cfg.missing();
    if (missing) return refuse(missing);
    if (!window.Paddle) return refuse("the payment script did not load");

    if (cfg.isSandbox()) {
      Paddle.Environment.set("sandbox");
      say("Sandbox: test cards only. Nothing here is a real purchase.");
    }
    Paddle.Initialize({
      token: cfg.environment().token,
      eventCallback: function (event) {
        if (event.name === "checkout.completed") {
          var txn = event.data && (event.data.transaction_id || event.data.id);
          // The thank-you page sends this email with the number: the number alone no longer gets the key (LON-7267).
          // Kept in this tab only, under the name key-lookup.js reads; never in the address.
          var email = event.data && event.data.customer && event.data.customer.email;
          try { if (txn && email) sessionStorage.setItem("pc:buyer", JSON.stringify({ txn: txn, email: email })); } catch (e) { /* storage off */ }
          say("Payment complete. Fetching your licence key…");
          setTimeout(function () { window.location.href = cfg.thanksUrl(txn); }, 1500);
        }
        if (event.name === "checkout.error" || event.name === "checkout.payment-error") console.warn(event.name, event);
      }
    });
    buttons.forEach(function (b) {
      b.disabled = false;
      b.addEventListener("click", open);
    });
  }

  if (!cfg || !cfg.offered()) return;   // Not on sale: the page keeps its "not on sale yet" wording, no Paddle.
  var published = cfg.isSandbox() ? Promise.resolve(true)   // A sandbox test needs no published build.
    : (window.ProofCopyDownload || Promise.resolve(null));
  published.then(function (build) {
    if (!build) return;   // Live but nothing to download yet: still "not on sale yet", no Paddle.
    openShop();
    loadPaddle().then(start);
  });
})();
