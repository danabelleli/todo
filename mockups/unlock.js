// Mockup only: no real payment, email or code check happens here. Any 6 digits work.
const $ = (s) => document.querySelector(s);
const show = (step) => document.querySelectorAll('[data-step]').forEach((el) => { el.hidden = el.dataset.step !== step; });
$('#have').onclick = () => { show('email'); $('#email').focus(); };
document.querySelectorAll('.back').forEach((b) => { b.onclick = () => show('pay'); });
$('#find').onsubmit = (e) => { e.preventDefault(); show('code'); $('#code').focus(); };
$('#code').oninput = () => { $('#unlock .err').textContent = ''; };
$('#unlock').onsubmit = (e) => {
  e.preventDefault();
  if (!/^\d{6}$/.test($('#code').value.trim())) { $('#unlock .err').textContent = 'That code didn\u2019t work. Check it and try again.'; return; }
  show('done');
};
if (location.hash === '#paid') show('done');
