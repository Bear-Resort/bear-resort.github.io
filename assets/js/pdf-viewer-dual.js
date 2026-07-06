(function () {
  const urlParams = new URLSearchParams(window.location.search);
  const url1 = urlParams.get('pdf');
  const url2 = urlParams.get('pdfChn');

  const canvasTop = document.getElementById('pdf-render-top');
  const canvasBottom = document.getElementById('pdf-render-bottom');
  const loadingMsg = document.getElementById('loading');

  if (!canvasTop || !canvasBottom || !loadingMsg) return;

  const ctxTop = canvasTop.getContext('2d');
  const ctxBottom = canvasBottom.getContext('2d');

  if (!url1 || !url2) {
    loadingMsg.textContent = 'Invalid URL.';
    return;
  }

  let pdfDoc1 = null;
  let pdfDoc2 = null;
  let pageNum = 1;
  let pageCount1 = 0;
  let pageCount2 = 0;
  const scale = 5.0;

  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  function renderPage(num) {
    loadingMsg.style.display = 'block';

    pdfDoc1.getPage(num).then((page) => {
      const viewport = page.getViewport({ scale });
      canvasTop.height = viewport.height;
      canvasTop.width = viewport.width;

      page.render({ canvasContext: ctxTop, viewport }).promise.then(() => {
        const pageNumEl = document.getElementById('page-num');
        if (pageNumEl) pageNumEl.textContent = pageNum;
      });
    });

    pdfDoc2.getPage(num).then((page) => {
      const viewport = page.getViewport({ scale });
      canvasBottom.height = viewport.height;
      canvasBottom.width = viewport.width;

      page.render({ canvasContext: ctxBottom, viewport }).promise.then(() => {
        loadingMsg.style.display = 'none';
        const pageCountEl = document.getElementById('page-count');
        if (pageCountEl) pageCountEl.textContent = Math.max(pageCount1, pageCount2);
      });
    });
  }

  function queueRenderPage(num) {
    const maxPages = Math.min(pageCount1, pageCount2);
    if (num >= 1 && num <= maxPages) {
      pageNum = num;
      renderPage(pageNum);
    }
  }

  window.nextPage = function nextPage() {
    if (pageNum < Math.min(pageCount1, pageCount2)) {
      queueRenderPage(pageNum + 1);
    }
  };

  window.prevPage = function prevPage() {
    if (pageNum > 1) {
      queueRenderPage(pageNum - 1);
    }
  };

  pdfjsLib
    .getDocument({ url: url1 })
    .promise.then((doc) => {
      pdfDoc1 = doc;
      pageCount1 = doc.numPages;
      if (pdfDoc2) renderPage(pageNum);
    })
    .catch((err) => {
      console.error('PDF load error 1:', err);
      loadingMsg.textContent = 'Failed to load the first PDF. Refresh or try again.';
    });

  pdfjsLib
    .getDocument({ url: url2 })
    .promise.then((doc) => {
      pdfDoc2 = doc;
      pageCount2 = doc.numPages;
      if (pdfDoc1) renderPage(pageNum);
    })
    .catch((err) => {
      console.error('PDF load error 2:', err);
      loadingMsg.textContent = 'Failed to load the second PDF. Refresh or try again.';
    });
})();
