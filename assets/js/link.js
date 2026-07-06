// Open marked external links in a new tab; leave internal navigation unchanged.

document.querySelectorAll('a[data-external], a[href^="http"]').forEach((link) => {
  if (link.closest('.topnav')) return;
  if (link.hostname === window.location.hostname) return;
  link.setAttribute('target', '_blank');
  link.setAttribute('rel', 'noopener');
});
