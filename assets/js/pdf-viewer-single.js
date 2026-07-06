(function () {
  const urlParams = new URLSearchParams(window.location.search);
  const url = urlParams.get('pdf');

  const pdfContainer = document.getElementById('pdf-viewer-container');
  const canvas = document.getElementById('pdf-render');
  const textLayerDiv = document.querySelector('.textLayer');
  const loadingMsg = document.getElementById('loading');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');
  const pageNumDisplay = document.getElementById('page-num');

  if (!canvas || !textLayerDiv || !loadingMsg) return;

  const ctx = canvas.getContext('2d');

  if (!url) {
    loadingMsg.textContent = 'Invalid URL.';
    return;
  }

  let pdfDoc = null;
  let pageNum = Number(localStorage.getItem(`page-${url}`) ?? localStorage.getItem('page') ?? '1');
  let pageCount = 0;

  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  pageNumDisplay?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    renderPage(Number(document.getElementById('page-num').value));
  });

  function checkPage() {
    if (nextBtn) nextBtn.disabled = pageNum >= pageCount;
    if (prevBtn) prevBtn.disabled = pageNum <= 1;
  }

  function getResponsiveScale(originalPdfWidth) {
    const container = document.getElementById('pdf-viewer-container');
    const containerWidth = container ? container.offsetWidth : originalPdfWidth;
    return containerWidth / originalPdfWidth;
  }

  function renderPage(num) {
    if (!pdfDoc) return;

    pageNum = num % pageCount;
    if (pageNum <= 0) {
      pageNum += pageCount;
    }
    localStorage.setItem(`page-${url}`, pageNum.toString());
    loadingMsg.style.display = 'block';

    pdfDoc.getPage(pageNum).then((page) => {
      const unscaledViewport = page.getViewport({ scale: 1 });
      const scale = getResponsiveScale(unscaledViewport.width);

      const viewport = page.getViewport({ scale });
      const imgviewport = page.getViewport({ scale: scale * 3 });
      const textviewport = page.getViewport({ scale });

      canvas.width = viewport.width * 3;
      canvas.height = viewport.height * 3;
      canvas.style.width = viewport.width + 'px';
      canvas.style.height = viewport.height + 'px';

      textLayerDiv.innerHTML = '';
      textLayerDiv.style.width = viewport.width + 'px';
      textLayerDiv.style.height = viewport.height + 'px';
      textLayerDiv.style.position = 'absolute';
      textLayerDiv.style.top = '0';
      textLayerDiv.style.left = '0';
      textLayerDiv.style.setProperty('--scale-factor', viewport.scale);

      const renderContext = {
        canvasContext: ctx,
        viewport: imgviewport,
      };

      page.render(renderContext).promise.then(() => {
        loadingMsg.style.display = 'none';
        if (pageNumDisplay) pageNumDisplay.value = pageNum;
        textLayerDiv.innerHTML = '';
        checkPage();
        page.getTextContent().then((textContent) => {
          pdfjsLib.renderTextLayer({
            textContent,
            container: textLayerDiv,
            viewport: textviewport,
            textDivs: [],
          });
        });
      });
    });
  }

  window.addEventListener('resize', () => {
    if (pdfDoc) renderPage(pageNum);
  });

  window.prevPage = function prevPage() {
    if (pageNum > 1) renderPage(pageNum + 1 - 1);
  };

  window.nextPage = function nextPage() {
    if (pageNum < pageCount) renderPage(pageNum + 1);
  };

  pdfjsLib
    .getDocument({ url })
    .promise.then((doc) => {
      pdfDoc = doc;
      pageCount = doc.numPages;
      const pageCountEl = document.getElementById('page-count');
      if (pageCountEl) pageCountEl.textContent = pageCount;
      renderPage(pageNum);
    })
    .catch((err) => {
      console.error('PDF load error:', err);
      loadingMsg.textContent = 'Failed to load PDF. Refresh or try logging in.';
    });
})();
