/* Inline PDF preview: <div class="pdf-inline" data-pdf="/files/...pdf"> or a Google Drive link.
   Site PDFs render with PDF.js (works on phones); Drive files use Drive's own preview. */
(function () {
  var PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38';
  var lib = null;
  function loadLib() {
    if (!lib) lib = import(PDFJS + '/build/pdf.min.mjs').then(function (m) {
      m.GlobalWorkerOptions.workerSrc = PDFJS + '/build/pdf.worker.min.mjs';
      return m;
    });
    return lib;
  }
  function driveId(u) { var m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(u || ''); return m ? m[1] : null; }

  function render(box) {
    var src = box.getAttribute('data-pdf');
    var status = box.querySelector('.pdf-inline-status');
    var id = driveId(src);
    if (id) {
      var f = document.createElement('iframe');
      f.src = 'https://drive.google.com/file/d/' + id + '/preview';
      f.title = box.getAttribute('data-title') || 'Preview';
      f.loading = 'lazy';
      f.className = 'pdf-inline-frame';
      if (status) status.remove();
      box.appendChild(f);
      return;
    }
    if (!/^\/files\/[\w\/.-]+\.pdf$/i.test(src)) return;
    loadLib().then(function (pdfjsLib) {
      return pdfjsLib.getDocument({ url: src, cMapUrl: PDFJS + '/cmaps/', cMapPacked: true, standardFontDataUrl: PDFJS + '/standard_fonts/' }).promise;
    }).then(function (pdf) {
      if (status) status.remove();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var target = Math.min(box.clientWidth - 12, 900);
      var chain = Promise.resolve();
      for (var n = 1; n <= pdf.numPages; n++) (function (n) {
        chain = chain.then(function () { return pdf.getPage(n); }).then(function (page) {
          var base = page.getViewport({ scale: 1 });
          var vp = page.getViewport({ scale: Math.max(target * dpr, 1400) / base.width });
          var c = document.createElement('canvas');
          c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
          c.setAttribute('aria-label', (box.getAttribute('data-title') || 'Page') + ' – page ' + n);
          box.appendChild(c);
          return page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        });
      })(n);
      return chain;
    }).catch(function () {
      if (status) status.textContent = 'Preview unavailable. Use the buttons above to open the PDF.';
    });
  }

  var boxes = document.querySelectorAll('.pdf-inline[data-pdf]');
  if (!boxes.length) return;
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); render(e.target); } });
    }, { rootMargin: '400px' });
    boxes.forEach(function (b) { io.observe(b); });
  } else {
    boxes.forEach(render);
  }
})();
