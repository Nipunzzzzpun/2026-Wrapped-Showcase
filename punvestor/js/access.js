/* Punvestor: accessibility. Text and button size, spoken updates, keyboard help. */
const html = document.documentElement;
function applyAccess() {
  html.style.setProperty('--fs', S.textSize / 100); html.style.setProperty('--tap', S.big ? 1.35 : 1);
  for (const [k, c] of [['boldText', 'bold'], ['spacing', 'spaced'], ['contrast', 'contrast'], ['handles', 'handles'], ['noHold', 'nohold'], ['hollow', 'hollow']]) html.classList.toggle(c, S[k]);
  setSpeed();
}
/* Screen readers read out whatever lands in this hidden line. Read Aloud says it with the device's own voice. */
const line = document.getElementById('say'); let clearing;
function announce(text) {
  if (S.announce) { line.textContent = ''; clearTimeout(clearing); clearing = setTimeout(() => { line.textContent = text; }, 60); }
  if (S.speak) speak(text);
}
function speak(text) {
  if (!window.speechSynthesis || !text) return; speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().filter(v => v.lang.startsWith('en')); u.lang = 'en-US'; u.voice = v.find(v => v.localService) || v[0] || null; speechSynthesis.speak(u);
}
/* What an element is called and what state it is in, in words. Passwords are never read. */
function describe(el) {
  const labelled = el.getAttribute('aria-labelledby'), wrap = el.closest('[role=radiogroup]');
  let t = el.getAttribute('aria-label') || (labelled && labelled.split(' ').map(i => document.getElementById(i)?.textContent).join(' ')) || (el.labels?.[0]?.textContent) || el.innerText || el.textContent || '';
  if (wrap) t = document.getElementById(wrap.getAttribute('aria-labelledby'))?.textContent + ', ' + t;
  const c = el.getAttribute('aria-checked'), x = el.getAttribute('aria-expanded');
  if (c) t += el.getAttribute('role') === 'switch' ? c === 'true' ? ', on' : ', off' : c === 'true' ? ', selected' : '';
  if (x) t += x === 'true' ? ', open' : ', closed';
  if (el.matches('input') && el.type !== 'password') t += ', ' + (el.type === 'range' ? el.getAttribute('aria-valuetext') || el.value : el.value || 'empty');
  if (el.disabled) t += ', not ready yet';
  return t.replace(/\s+/g, ' ').trim();
}
const PRESSABLE = 'button, input, a, [role=switch]';
document.addEventListener('focusin', (e) => { if (S.speak && e.target.matches(PRESSABLE) && e.target.matches(':focus-visible')) speak(describe(e.target)); });
document.addEventListener('click', (e) => { const b = e.target.closest(PRESSABLE); if (S.speak && b && b.isConnected) setTimeout(() => { if (b.isConnected && !speechSynthesis.speaking) speak(describe(b)); }, 80); });
