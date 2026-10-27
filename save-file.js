/* Saving a generated file (the PDF). Same call the page used inside Claude: save({ filename, data }) returns a promise
   that rejects with { code: 'declined' } when the person cancels. On phones it opens the share sheet, elsewhere it downloads.
   Stage 3 (Capacitor) adds a native branch here: @capacitor/filesystem, then @capacitor/share. */
(function () {
  'use strict';

  function isPhone() {
    return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  function download(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    return Promise.resolve();
  }

  window.MoodSaveFile = {
    save: function (opts) {
      var blob = opts.data, filename = opts.filename;
      if (isPhone() && navigator.share && navigator.canShare && typeof File === 'function') {
        var file = new File([blob], filename, { type: blob.type });
        if (navigator.canShare({ files: [file] })) {
          return navigator.share({ files: [file], title: filename }).catch(function (err) {
            if (err && err.name === 'AbortError') throw { code: 'declined' };
            return download(filename, blob);
          });
        }
      }
      return download(filename, blob);
    }
  };
})();
