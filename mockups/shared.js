// Mockup only: the store link goes in here once Alba is approved.
document.querySelectorAll('.btn.phone').forEach((b) => b.addEventListener('click', () => {
  const url = 'https://albaplanner.vercel.app';
  if (navigator.share) navigator.share({ title: 'Alba, a calm daily planner', url }).catch(() => {});
  else location.href = 'mailto:?subject=Alba&body=' + encodeURIComponent('Open this on my computer: ' + url);
}));
