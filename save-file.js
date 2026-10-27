/* Saving a generated file (the PDF). Same call the page used inside Claude: save({ filename, data }) returns a promise
   that rejects with { code: 'declined' } when the person cancels. In the iOS/Android app the file is written to the app's
   cache with @capacitor/filesystem and handed to the share sheet with @capacitor/share. In a browser, phones get the
   share sheet and everything else downloads. */
(function () {
  'use strict';

  function nativePlugins() {
    var C = window.Capacitor;
    if (!C || !C.isNativePlatform || !C.isNativePlatform() || !C.Plugins) return null;
    return C.Plugins.Filesystem && C.Plugins.Share ? C.Plugins : null;
  }

  function toBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result).split(',')[1]); };
      r.onerror = function () { reject(r.error); };
      r.readAsDataURL(blob);
    });
  }

  function saveNative(P, filename, blob) {
    return toBase64(blob).then(function (data) {
      return P.Filesystem.writeFile({ path: filename, data: data, directory: 'CACHE' });
    }).then(function (res) {
      return P.Share.share({ title: filename, files: [res.uri] }).catch(function (err) {
        if (err && /cancel/i.test(String(err.message || err))) throw { code: 'declined' };
        throw err;
      });
    });
  }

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
      var P = nativePlugins();
      if (P) return saveNative(P, filename, blob);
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
