document.addEventListener('DOMContentLoaded', () => {
  const navId = document.body.dataset.navId;
  if (!navId) return;
  const activeLink = document.getElementById(navId);
  if (activeLink) activeLink.classList.add('active');
});
