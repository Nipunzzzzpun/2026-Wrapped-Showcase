/* Punvestor: the pages inside Settings, all made from the pieces on the General page. */

const safe = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`); // typed text is never treated as code

/* ---------- pieces ---------- */
const piece = {
  section: (name, body, cls = '') => `<section class="${cls}"><h2>${name}</h2>${body}</section>`,
  text: (key, name, hint) => `<div class="line"><label for="x-${key}">${name}</label><input id="x-${key}" data-s="${key}" value="${safe(S[key])}" placeholder="${hint}" maxlength="30" autocomplete="off"></div>`,
  fact: (name, value, id = '') => `<div class="line"><span>${name}</span><span class="fact"${id ? ` id="${id}"` : ''}>${value}</span></div>`,
  toggle: (key, name, on) => `<div class="line"><span id="s-${key}">${name}</span><button class="switch" role="switch" data-act="switch" data-k="${key}" aria-labelledby="s-${key}" aria-checked="${on}"><i></i></button></div>`,
  theme: (key, name, value) => `<div class="line"><span id="m-${key}">${name}</span><div class="theme" role="radiogroup" aria-labelledby="m-${key}" data-k="${key}" data-v="${value}"><button role="radio" data-act="theme" data-v="light" aria-label="Light" aria-checked="${value === 'light'}">${icon('light_mode')}</button><button role="radio" data-act="theme" data-v="dark" aria-label="Dark" aria-checked="${value === 'dark'}">${icon('dark_mode')}</button></div></div>`,
  slider: (key, name, value, min, max) => `<div class="line"><label for="r-${key}">${name}</label></div><div class="slider" style="--p:${(value - min) / (max - min) * 100}"><div class="track"><i></i><b></b></div><input type="range" id="r-${key}" data-r="${key}" min="${min}" max="${max}" value="${value}" aria-valuetext="${value}%"><output aria-hidden="true">${value}%</output></div>`,
  color: (key, name, value) => `<button class="favor" data-act="color" data-k="${key}"><span>${name}</span><i style="background:${value}"></i><b class="sr">${value}</b></button>`,
  action: (act, name) => `<button class="rowbtn" data-act="${act}"><span>${name}</span>${icon('arrow_forward')}</button>`,
  hold: (act, name) => `<button class="rowbtn" data-hold="${act}" aria-label="${name}, hold to reset"><span>${name}</span>${icon('arrow_forward')}</button>`,
  answer: (q, a) => `<div class="ask"><button class="rowbtn" data-act="ask" aria-expanded="false"><span>${q}</span>${icon('arrow_forward')}</button><div class="fold"><div><p>${a}</p></div></div></div>`
};

/* ---------- pages ---------- */
const SECTION = {
  general: () => piece.section('Profile', piece.text('username', 'Username', 'Your name'))
    + piece.section('Cards', piece.toggle('hide', 'Hide Amounts', S.hide) + piece.toggle('percent', 'Show Percent', S.percent) + piece.toggle('baht', 'Show Baht Sign', S.baht))
    + piece.section('Starting Up', piece.toggle('openStart', 'Reopen My Last Card', S.openStart)),

  /* Help > Example Buttons: the pieces to build with. Nothing here is saved. */
  examples: () => piece.section('Textboxes', `
      <div class="line"><label for="t1">Username</label><input id="t1" data-t="username" autocomplete="off"></div>
      <div class="line"><label for="t2">Email</label><input id="t2" data-t="email" autocomplete="off"></div>
      <div class="line"><label for="t3">Password</label><input id="t3" data-t="password" type="password" autocomplete="new-password" placeholder="••••••••••••"></div>
      <div class="line"><label for="t5">Phone Number</label><span class="phone"><input id="t4" data-t="code" aria-label="Country code" inputmode="tel" autocomplete="off"><input id="t5" data-t="phone" inputmode="tel" autocomplete="off"></span></div>
      ${piece.color('test', 'Favorite Color', TEST.color)}`)
    + piece.section('Switches', piece.toggle('test-off', 'Example Off', TEST.off) + piece.toggle('test-on', 'Example On', TEST.on) + piece.theme('test', 'Example Theme', TEST.theme))
    + piece.section('Sliders', piece.slider('test', 'Example On', TEST.slider, 0, 100))
    + piece.section('Sorting and Ordering Tests', vaultHTML('test')),

  appearance: () => { const p = paletteFor(S);
    return piece.section('Colors', `<div id="accent" class="${S.adv ? 'gray' : ''}"${S.adv ? ' inert' : ''}>${piece.color('main', 'Main Revolving Color', mainShown(S)) + piece.toggle('revolve', 'Revolve Everything', S.revolve)}</div>` + piece.theme('mode', 'Theme', S.mode) + piece.toggle('adv', 'Advance Coloring Mode', S.adv), 'first')
      + piece.section('Saved Themes', vaultHTML('themes'), 'saved')
      // Color Tiles sits among the advanced colors but always works: stocks have their own colors, so it only has a switch
      + `<div id="advanced" class="${S.adv ? '' : 'gray'}">${ELEMENTS.map(([name, list]) => piece.section(name, (name === 'App Icon' ? '<div class="logo"></div>' : '') + list.map(([k, n]) => piece.color(k, n, p[k])).join('')).replace('<section', S.adv ? '<section' : '<section inert')
        + (name === 'Cards' ? piece.section('Color Tiles', piece.toggle('hollow', 'Hollow Tiles', S.hollow), 'free') : '')).join('')}</div>`; },

  permissions: () => piece.section('Storage', piece.toggle('save', 'Remember My Changes', S.save) + piece.toggle('guard', 'Protect From Clean-up', guarded))
    + piece.section('Your Device', piece.fact('Photos', 'Never') + piece.fact('Camera', 'Never') + piece.fact('Location', 'Never') + piece.fact('Microphone', 'Never')),

  billing: () => piece.section('Billing', piece.fact('Plan', 'Free') + piece.fact('Payments', 'None'))
    + piece.section('Information', piece.fact('App', 'Punvestor') + (S.username.trim() ? piece.fact('Name', safe(S.username)) : '') + piece.fact('Version', VERSION) + piece.fact('Portfolios', CARDS.length) + piece.fact('Your Data', 'This device')),

  updates: () => piece.section('Version', piece.fact('Installed', VERSION) + piece.fact('Latest', latest || 'Not checked', 'latest')) + piece.section('Check', piece.toggle('autoCheck', 'Check When Opening', S.autoCheck) + piece.action('update', 'Check for Updates') + ringHTML()),

  others: () => piece.section('Animations', piece.toggle('motion', 'Animations', S.motion) + (Particles.supported() ? piece.toggle('particles', 'Menu Particles', S.particles) : piece.fact('Menu Particles', 'Not supported')) + piece.slider('speed', 'Animation Speed', S.speed, 50, 200))
    + piece.section('Search', piece.toggle('typos', 'Forgive Typing Mistakes', S.typos)),

  defaults: () => piece.section('Appearance', piece.hold('resetColors', 'Original Colors') + piece.hold('removePresets', 'Remove All Presets')) + piece.section('Order', piece.hold('resetCards', 'Card Order') + piece.hold('resetMenu', 'Menu Order')) + piece.section('Everything', piece.hold('resetAll', 'All Settings and Order')),

  accessibility: () => piece.section('Reading', piece.slider('textSize', 'Text Size', S.textSize, 80, 150) + piece.toggle('boldText', 'Bold Text', S.boldText) + piece.toggle('spacing', 'Wider Letter Spacing', S.spacing))
    + piece.section('Seeing', piece.toggle('contrast', 'Increase Contrast', S.contrast) + piece.toggle('blind', 'Color Blind Friendly', S.blind))
    + piece.section('Moving', piece.toggle('calm', 'Reduce Motion', S.calm))
    + piece.section('Touching', piece.toggle('big', 'Bigger Buttons', S.big) + piece.toggle('handles', 'Always Show Handles', S.handles) + piece.toggle('noHold', 'Reset Without Holding', S.noHold))
    + piece.section('Hearing the Screen', piece.toggle('announce', 'Screen Reader Updates', S.announce) + piece.toggle('speak', 'Read Aloud', S.speak)),

  help: () => piece.section('Questions', piece.answer('How do I move a card?', 'Tap the card, then hold Move Item and drag. You can also change the number.')
    + piece.answer('How do I change the colors?', 'Go to Appearance and pick a Main Revolving Color. Everything else matches it by itself. Turn off Revolve Everything to go back to black or white.')
    + piece.answer('How do I change just one color?', 'In Appearance, turn on Advance Coloring Mode, then pick a color for any element. It turns the main color off while it is on.')
    + piece.answer('How do I save a theme?', 'In Appearance, set the colors you like, then press Add under Saved Themes. Tap a saved theme to use it.')
    + piece.answer('How do I go back to Overview?', 'Tap the button at the bottom, then Overview.')
    + piece.answer('How do I undo everything?', 'Go to Restoring Defaults and hold what you want to reset until its border is full.')
    + piece.answer('How do I make things easier to see?', 'Go to Accessibility. You can make text bigger, increase contrast and more.')
    + piece.answer('Does Punvestor cost anything?', 'No. There is nothing to pay.')) + piece.section('Testing', piece.action('examples', 'Example Buttons'))
};
