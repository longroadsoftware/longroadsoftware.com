/* The Proof Copy download link.
 * The app's own updater reads /proofcopy/latest.json. ProofCopy's scripts/publish-update.sh writes
 * that file, with the zip, from a notarized and stapled build only. The page reads the same file,
 * so one place says which build is current and no version is written into the HTML.
 * A link marked data-proofcopy-download (and a hidden wrapper marked data-proofcopy-download-wrap)
 * stays hidden until that file names a download on this site. */
(function () {
  var links = document.querySelectorAll("[data-proofcopy-download]");
  if (!links.length || !window.fetch) return;
  var site = "https://longroadsoftware.com/proofcopy/";

  function usable(m) {
    return m && typeof m.url === "string" && m.url.indexOf(site) === 0 &&
      typeof m.version === "string" && /^[0-9]+(\.[0-9]+){0,3}$/.test(m.version);
  }

  fetch("/proofcopy/latest.json", { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (m) {
      if (!usable(m)) return;
      links.forEach(function (a) {
        a.href = m.url;
        a.textContent = "Download Proof Copy " + m.version;
        a.hidden = false;
        var wrap = a.closest("[data-proofcopy-download-wrap]");
        if (wrap) wrap.hidden = false;
      });
    })
    .catch(function () { /* No feed yet: the link stays hidden. */ });
})();
