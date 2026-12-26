// Drawings: the capybara (hero), the caiman (boss) and the icon set.
const capy = ({ chew = 0, orange = 1, mood = '' } = {}) => `<svg class="cap" viewBox="0 0 260 200" role="img" aria-label="Capivara do Mastiga">
<ellipse cx="150" cy="192" rx="104" ry="7" fill="#0003"/>
<path d="M92 190V120c0-34 34-54 78-54 50 0 78 34 78 78v46z" fill="#a3662f"/>
<path d="M176 66c44 4 72 36 72 78v46h-34c10-46-2-92-38-124z" fill="#8a5324"/>
<path d="M100 190v-14c0-8 6-12 14-12s14 4 14 12v14zM196 190v-14c0-8 6-12 14-12s14 4 14 12v14z" fill="#6f411b"/>
<ellipse cx="126" cy="45" rx="13" ry="15" fill="#8a5324"/><ellipse cx="127" cy="47" rx="6.500" ry="8" fill="#5f3614"/>
<g class="${chew ? 'jaw' : ''}"><path d="M32 100c0 26 18 38 46 38h40V92H32z" fill="#8a5324"/></g>
<path d="M22 84c0-20 16-26 38-30 16-14 34-20 54-18 26 3 38 22 38 48 0 28-16 42-42 42H48c-18 0-26-16-26-42z" fill="#b9773a"/>
<path d="M60 54c16-14 34-20 54-18 12 1 21 6 27 14-28-8-54-4-81 4z" fill="#d1914f"/>
<path d="M22 82c0-18 14-24 32-27 6 12 4 30-8 38-9 5-22 2-24-11z" fill="#6f411b"/>
<ellipse cx="32" cy="72" rx="4" ry="5.500" fill="#2e1705"/><ellipse cx="46" cy="69" rx="4" ry="5.500" fill="#2e1705"/>
<path d="M36 112c18 6 40 5 56-3" fill="none" stroke="#5f3614" stroke-width="4" stroke-linecap="round"/>
${mood === 'sad' ? '<circle cx="96" cy="74" r="7" fill="#241104"/><path d="M84 62l20-5" stroke="#5f3614" stroke-width="5" stroke-linecap="round"/><path d="M92 88c-5 8-5 13 0 14s6-6 0-14z" fill="#7cc4ff"/>'
: mood === 'joy' ? '<path d="M86 78c4-10 18-10 22 0" fill="none" stroke="#241104" stroke-width="5.500" stroke-linecap="round"/>'
: '<circle cx="97" cy="74" r="8" fill="#241104"/><circle cx="94" cy="71" r="2.600" fill="#fff"/><path d="M86 68c5-6 16-7 23 0" fill="none" stroke="#8a5324" stroke-width="6" stroke-linecap="round"/>'}
<ellipse cx="112" cy="96" rx="10" ry="6" fill="#e58a5a" opacity=".6"/>
${orange ? '<circle cx="98" cy="20" r="17" fill="#ff9419"/><path d="M98 3a17 17 0 0 1 9 31c4-12 2-23-9-31z" fill="#e87400"/><path d="M98 5c2-6 9-8 14-5-1 6-8 8-14 5z" fill="#2f9e5b"/>' : ''}
${chew ? '<g fill="#fff" stroke="#c9d4e6" stroke-width="2"><path d="M4 100l22-6 6 20-22 6z"/></g><path d="M10 105l13-4M12 111l13-4" stroke="#1a5cff" stroke-width="2.500"/>' : ''}
</svg>`;
const caiman = () => `<svg viewBox="0 0 260 180" role="img" aria-label="Jacaré, o chefão da unidade">
<path d="M70 180c0-60 30-92 84-92 60 0 96 40 96 92z" fill="#1c7f5c"/><path d="M160 88c56 2 90 42 90 92h-40c4-40-10-74-50-92z" fill="#12634a"/>
<path d="M150 90l12-20 12 20 14-14 8 20 16-8 2 22z" fill="#0d4f3a"/>
<path d="M8 112h140v24c0 10-8 14-18 14H40c-20 0-32-14-32-38z" fill="#12634a"/>
<path d="M4 98c0-14 12-20 28-22l58-8c4-22 16-32 32-32s30 14 30 38v36H18c-9 0-14-4-14-12z" fill="#259c72"/>
<path d="M18 110l8 14 8-14zM42 110l8 14 8-14zM66 110l8 14 8-14zM90 110l8 14 8-14z" fill="#fff"/>
<ellipse cx="20" cy="84" rx="5" ry="4" fill="#0b3d2d"/>
<path d="M76 56h66v10c0 12-8 18-17 18s-15-6-16-14c-1 8-7 13-15 13-10 0-18-7-18-18z" fill="#111820"/><path d="M84 61l10-1-7 14zM116 61l10-1-7 14z" fill="#4a5a6b"/>
</svg>`;
const river = `<svg class="river" viewBox="0 0 1200 170" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70C90 14 200 6 330 52 450 0 560 4 680 50 800-6 930-4 1040 46c60-26 110-24 160-6v130H0z" fill="#0f47cf"/><path d="M0 112c100-16 200-16 300 0s200 16 300 0 200-16 300 0 200 16 300 0v58H0z" fill="#0d3fc0"/></svg>`;
const scene = `<svg viewBox="0 0 420 330" role="img" aria-label="Capivara no rio com uma laranja na cabeça"><circle cx="318" cy="92" r="62" fill="#ffc72e"/>
<g stroke="#0a7a57" stroke-width="7" stroke-linecap="round" fill="none"><path d="M392 300c-4-60-2-110-14-168M372 300c2-40-4-80-18-116"/></g><g fill="#7a4a21"><rect x="370" y="104" width="15" height="44" rx="7"/><rect x="345" y="160" width="14" height="38" rx="7"/></g>
<g class="bob"><svg x="52" y="62" width="290" height="224" viewBox="0 0 260 200">${capy().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>
<path d="M46 274c0-14 60-22 156-22s156 8 156 22c0 34-40 56-156 56S46 308 46 274z" fill="#0d3fc0"/><path d="M118 270c26-7 52-7 78 0M250 276c20-6 40-6 60 0" stroke="#8fb2ff" stroke-width="5" stroke-linecap="round" fill="none"/></svg>`;
const P_ = { // 24x24, filled
  fire: '<path d="M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3-1-6 1-9z" fill="#ff7a1a"/><path d="M12 12c1 2 3 3 3 5.500a3 3 0 0 1-6 0c0-2 2-3 3-5.500z" fill="#ffd84d"/>',
  bolt: '<path d="M13 2L4 14h6l-1 8 10-13h-7z" fill="#ffc72e" stroke="#d99a00"/>',
  map: '<path d="M5 20c0-4 14-3 14-8S6 9 6 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="6" cy="4" r="3" fill="currentColor"/><circle cx="5" cy="20" r="3" fill="currentColor"/>',
  loop: '<path d="M19 12a7 7 0 1 1-2-5M18 2v5h-5" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
  cup: '<path d="M7 3h10v7a5 5 0 0 1-10 0zM10 15h4v3h3v3H7v-3h3z" fill="currentColor"/><path d="M7 5H3c0 4 2 6 5 6M17 5h4c0 4-2 6-5 6" fill="none" stroke="currentColor" stroke-width="2"/>',
  star: '<path d="M12 2l3 6.600 7 .8-5.200 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L2 9.400l7-.8z" fill="currentColor"/>',
  check: '<path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="3"/>',
  ear: '<path d="M4 14v-2a8 8 0 0 1 16 0v2" fill="none" stroke="currentColor" stroke-width="2.500"/><rect x="2" y="13" width="6" height="8" rx="2.500" fill="currentColor"/><rect x="16" y="13" width="6" height="8" rx="2.500" fill="currentColor"/>',
  boss: '<path d="M3 8l4 4 5-8 5 8 4-4-2 12H5z" fill="currentColor"/>',
  x: '<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  clip: '<path d="M8 12l6-6a3 3 0 0 1 5 4l-9 9a5 5 0 0 1-7-7l8-8" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round"/>',
  doc: '<path d="M5 2h9l5 5v15H5z" fill="currentColor"/><path d="M8 12h8M8 16h6" stroke="var(--bg)" stroke-width="2"/>',
  link: '<path d="M10 14l4-4M8 11l-3 3a4 4 0 0 0 5 5l3-3M16 13l3-3a4 4 0 0 0-5-5l-3 3" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/>',
  mic: '<rect x="8" y="2" width="8" height="13" rx="4" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round"/>',
  play: '<path d="M6 3l15 9-15 9z" fill="currentColor"/>', stop: '<rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/>',
  heart: '<path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 3-2 7-10 13z" fill="#ff5a5f"/>',
  sound: '<path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="M16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  mute: '<path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P_[n]}</svg>`;
const medal = (n, c) => `<svg viewBox="0 0 70 80" aria-hidden="true"><path d="M20 44l-8 32 14-6 9 9 9-9 14 6-8-32z" fill="#c0262f"/><circle cx="35" cy="30" r="28" fill="${c}"/><circle cx="35" cy="30" r="21" fill="#fff3"/><svg x="21" y="16" width="28" height="28" viewBox="0 0 24 24" color="#fff">${P_[n]}</svg></svg>`;
