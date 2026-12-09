/* The published Proof Copy build, and the download link.
 * The app's own updater reads /proofcopy/latest.json (no hyphen, unlike the /proof-copy/ pages: the
 * address is fixed in the shipped app, ProofCopy Sources/ProofCopyCore/UpdateManifest.swift, so it
 * must stay as it is). ProofCopy's scripts/publish-update.sh writes
 * that file, with the zip, from a notarized and stapled build only. The page reads the same file,
 * so one place says which build is current and no version is written into the HTML.
 * window.ProofCopyDownload is a promise of that build ({url, version}), or null when none is
 * published; buy.js waits on it too, so nobody can pay for an app they cannot download.
 * A link marked data-proofcopy-download (and a hidden wrapper marked data-proofcopy-download-wrap)
 * stays hidden until that file names a download on this site. On the product page the link also
 * sits inside a data-proofcopy-onsale wrapper, so it shows only once buying is open (buy.js). */
window.ProofCopyDownload = (function () {
  var site = "https://longroadsoftware.com/proofcopy/";

  function usable(m) {
    return m && typeof m.url === "string" && m.url.indexOf(site) === 0 &&
      typeof m.version === "string" && /^[0-9]+(\.[0-9]+){0,3}$/.test(m.version);
  }

  if (!window.fetch) return Promise.resolve(null);
  return fetch("/proofcopy/latest.json", { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (m) { return usable(m) ? m : null; })
    .catch(function () { return null; });   // No feed yet: nothing is published.
})();

window.ProofCopyDownload.then(function (m) {
  if (!m) return;
  document.querySelectorAll("[data-proofcopy-download]").forEach(function (a) {
    a.href = m.url;
    a.textContent = "Download Proof Copy " + m.version;
    a.hidden = false;
    var wrap = a.closest("[data-proofcopy-download-wrap]");
    if (wrap) wrap.hidden = false;
  });
});
