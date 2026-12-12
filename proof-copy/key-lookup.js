/* Fetches a licence key with the transaction number and the buyer's email (LON-7267, audit M3). The number
 * alone is no longer enough: it is on receipts and in support mail. Used by thanks.html and key.html here. */
window.ProofCopyKey = (function () {
  var STORE = "pc:buyer";   // remember() writes it at checkout.completed (buy.js)

  function answer(r) { return r.json().then(function (body) { return { status: r.status, body: body }; }); }

  /** POST /key {transaction_id, email}, and nothing else: there is no lookup by number alone (mediaflow-licence#54). */
  function lookup(base, txn, email) {
    return window.fetch(base + "/key", { method: "POST", cache: "no-store", referrerPolicy: "origin",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transaction_id: txn, email: email }) })
      .then(answer);
  }

  /** Whether the service said no purchase matches this number and email. It answers a wrong email exactly as a number
   *  nobody bought: 404 "unknown_transaction" (mediaflow-licence src/keyemail.ts, noSuchPurchase). Any other 404, such
   *  as "not_found" from a service without POST /key, is a fault, not a wrong email. */
  function noMatch(res) { return res.status === 404 && !!res.body && res.body.error === "unknown_transaction"; }

  /** The checkout's email, kept in this tab only (sessionStorage) so the thank-you page can send it. Never in the address. */
  function remember(txn, email) {
    try { if (txn && email) window.sessionStorage.setItem(STORE, JSON.stringify({ txn: txn, email: email })); } catch (e) { /* storage off */ }
  }

  /** The email remembered for this transaction number, or "". */
  function recall(txn) {
    try {
      var kept = JSON.parse(window.sessionStorage.getItem(STORE) || "null");
      return kept && kept.txn === txn && typeof kept.email === "string" ? kept.email : "";
    } catch (e) { return ""; }
  }

  /** Drops the remembered email once the key is on screen, so it is not kept for the rest of the tab's life. */
  function forget() {
    try { window.sessionStorage.removeItem(STORE); } catch (e) { /* storage off */ }
  }

  /** Deliberately loose: the same shape check the licence service makes (keyemail.ts emailHashOf). Do not tighten it; the service decides whether it is the buyer's. */
  function isEmail(text) { return /^[^\s@]+@[^\s@]+$/.test(text); }

  return { lookup: lookup, noMatch: noMatch, remember: remember, recall: recall, forget: forget, isEmail: isEmail };
})();
