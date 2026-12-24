/* Yearbook Signatures kept on this site, for people whose year is too long to
   wait for. signatures.html asks here only when the 24-hour Yearbook Memory has
   nothing for that handle. Each file holds names, handles, photo links and
   counts, never the text of anyone's notes. To forget someone, delete their
   file and their line below. */
window.MMSavedYears = (function () {
  var HAVE = ['sign:2026:benfordtalentalchemy', 'sign:2026:samillingworth'];
  return {
    get: async function (key) {
      if (HAVE.indexOf(key) < 0) return null;
      try {
        var r = await fetch('yearbook-saved/' + key.replace(/:/g, '-') + '.json', { cache: 'no-cache' });
        return r.ok ? await r.json() : null;
      } catch (e) { return null; }
    }
  };
})();
