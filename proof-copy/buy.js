/* The Proof Copy buy button: opens Paddle's overlay checkout for the one Proof Copy price.
 * Reads paddle-config.js and download.js (load both first). The price on the page is written in the HTML;
 * Paddle's checkout shows the buyer's own currency and any tax itself. Nothing is calculated here.
 * The buy button and the hero's buy link stay hidden unless the switch is live (or ?sandbox=1),
 * and, for real purchases, until a notarized download is published: nobody pays for an app they cannot get. */
(function () {
  var cfg = window.ProofCopyPaddle;
  var notice = document.getElementById("buy-notice");
  var buttons = document.querySelectorAll("[data-paddle-buy='proofcopy']");
  var buyLinks = document.querySelectorAll("[data-proofcopy-buy-link]");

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

  if (!cfg || !cfg.offered()) return;   // Not on sale: the buy button and link stay hidden, no checkout loads.
  if (cfg.isSandbox()) return start();   // A sandbox test needs no published build.
  (window.ProofCopyDownload || Promise.resolve(null)).then(function (build) {
    if (!build) return say("Proof Copy is not ready to download yet, so it cannot be bought here yet.");
    show(buyLinks);
    start();
  });
})();
