const textareas = document.querySelectorAll('textarea');
if (textareas.length === 0) {
  /* no textareas on this page */
} else {
  function adjustHeight() {
    textareas.forEach((ta) => {
      ta.style.height = 'auto';
      ta.style.height = ta.scrollHeight + 'px';
    });
  }

  textareas.forEach((ta) => {
    ta.addEventListener('input', adjustHeight);
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
  });
}
