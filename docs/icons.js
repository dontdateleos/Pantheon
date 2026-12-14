/* Pantheon ability symbols: one flat cut-paper glyph per Blessing and passive.
   Every glyph is drawn on a 24×24 grid and filled with currentColor. */
(function (root) {
const G = {
  // ---- shapes shared by several gods
  spark: '<path d="M12 2l2.2 6.6L21 10l-5.4 3.6L17 21l-5-4.4L7 21l1.4-7.4L3 10l6.8-1.4z"/>',
  bolt: '<path d="M13.5 1.5 4.5 13.5h6l-2 9 9.5-12.5h-6.2z"/>',
  drum: '<path d="M4 7.5c0-1.9 3.6-3.5 8-3.5s8 1.6 8 3.5v9c0 1.9-3.6 3.5-8 3.5s-8-1.6-8-3.5z"/><path d="M4.5 9.3c1.6 1.2 4.3 1.9 7.5 1.9s5.9-.7 7.5-1.9" fill="none" stroke="#0f0d12" stroke-width="1.4"/><path d="M7 11.5l2.5 7.5M12 12l0 7.7M17 11.5l-2.5 7.5" stroke="#0f0d12" stroke-width="1.2"/>',
  dblaxe: '<path d="M11 2h2v20h-2z"/><path d="M12 4c-3-2.5-6.5-2.5-9-1v9c2.5 1.5 6 1.5 9-1z"/><path d="M12 4c3-2.5 6.5-2.5 9-1v9c-2.5 1.5-6 1.5-9-1z"/>',
  shield: '<path d="M12 1.5 3.5 4.5v6.8c0 5.4 3.6 9.3 8.5 11.2 4.9-1.9 8.5-5.8 8.5-11.2V4.5z"/>',
  shieldrune: '<path d="M12 1.5 3.5 4.5v6.8c0 5.4 3.6 9.3 8.5 11.2 4.9-1.9 8.5-5.8 8.5-11.2V4.5z"/><path d="M12 6v11M12 9l3-2.5M12 12l3-2.5" stroke="#0f0d12" stroke-width="1.8" fill="none"/>',
  wall: '<path d="M2 9h20v12H2z"/><path d="M2 9l2-4h3l-1 4M8 9l1-4h6l1 4M18 9l-1-4h3l2 4" /><path d="M2 15h20M8 9v6M16 9v6M5 15v6M12 15v6M19 15v6" stroke="#0f0d12" stroke-width="1.2"/>',
  chain: '<rect x="1.5" y="8" width="9" height="8" rx="4"/><rect x="13.5" y="8" width="9" height="8" rx="4"/><rect x="4" y="10.3" width="4" height="3.4" rx="1.7" fill="#0f0d12"/><rect x="16" y="10.3" width="4" height="3.4" rx="1.7" fill="#0f0d12"/><path d="M8 10.6h8v2.8H8z"/>',
  wolf: '<path d="M3 3l4.5 4h9L21 3l-1 8.5c0 4.6-3.6 8.7-8 9.5-4.4-.8-8-4.9-8-9.5z"/><path d="M8 11l2.6 1.2M16 11l-2.6 1.2" stroke="#0f0d12" stroke-width="1.6"/><path d="M10 16h4l-2 2.2z" fill="#0f0d12"/>',
  helm: '<path d="M4 13a8 8 0 0 1 16 0v3h-3v4h-3v-5h-4v5H7v-4H4z"/><path d="M2 9l3-6 1.5 5zM22 9l-3-6-1.5 5z"/>',
  veve: '<path d="M11 2h2v20h-2zM2 11h20v2H2z"/><circle cx="12" cy="12" r="3.2"/><path d="M6 6l2.4 2.4M18 6l-2.4 2.4M6 18l2.4-2.4M18 18l-2.4-2.4" stroke="currentColor" stroke-width="2"/><circle cx="5" cy="5" r="1.6"/><circle cx="19" cy="5" r="1.6"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="19" r="1.6"/>',
  bottle: '<path d="M10 1.5h4v2h-.5v4.3c2.2 1 3.7 3.1 3.7 5.6V22H6.8v-8.6c0-2.5 1.5-4.6 3.7-5.6V3.5H10z"/><path d="M8.5 14h7v5h-7z" fill="#0f0d12"/>',
  rise: '<path d="M2 18h20v4H2z"/><path d="M8 18v-6l-3 2 7-10 7 10-3-2v6z"/>',
  feast: '<path d="M3 13h18c0 4.4-4 8-9 8s-9-3.6-9-8z"/><path d="M12 13c-1-2-1-4 0-6M8.5 13c-1-1.6-1-3 0-4.6M15.5 13c1-1.6 1-3 0-4.6" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M11 3h2v2h-2z"/>',
  skull: '<path d="M12 2C7 2 3.5 5.6 3.5 10.2c0 2.8 1.3 4.9 3.3 6.2V20h3v-2h1.4v2h1.6v-2h1.4v2h3v-3.6c2-1.3 3.3-3.4 3.3-6.2C20.5 5.6 17 2 12 2z"/><circle cx="8.6" cy="10.5" r="2.2" fill="#0f0d12"/><circle cx="15.4" cy="10.5" r="2.2" fill="#0f0d12"/><path d="M12 13l1.2 2.2h-2.4z" fill="#0f0d12"/>',
  tophat: '<path d="M7 3h10v12H7z"/><path d="M2 15h20v3H2z"/><path d="M7 11h10v2H7z" fill="#0f0d12"/>',
  moons: '<path d="M7 5a7 7 0 1 0 0 14a9 9 0 0 1 0-14z"/><circle cx="12" cy="12" r="4.2"/><path d="M17 5a7 7 0 1 1 0 14a9 9 0 0 0 0-14z"/>',
  cauldron: '<path d="M3 9h18v2c0 5-4 9-9 9s-9-4-9-9z"/><path d="M5 20l-1.5 2.5M19 20l1.5 2.5" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="5.5" r="2"/><circle cx="14" cy="3.5" r="1.4"/><circle cx="15.5" cy="7" r="1.1"/>',
  threeways: '<path d="M11 13h2v9h-2z"/><path d="M12 13 3 4l1.4-1.4L12 10.2l7.6-7.6L21 4z"/><path d="M11 1h2v8h-2z"/><circle cx="12" cy="12.5" r="2.5"/>',
  torch: '<path d="M10 11h4l-1 11h-2z"/><path d="M8 9h8l-1 3H9z"/><path d="M12 1c3 3 4 5 2.5 7.5h-5C8 6 9 3.5 12 1z"/>',
  key: '<circle cx="7" cy="12" r="5"/><circle cx="7" cy="12" r="2" fill="#0f0d12"/><path d="M11.5 10.8H22v2.4h-2v3.3h-2.4v-3.3h-1.6v2.6h-2.4v-2.6h-2.1z"/>',
  web: '<path d="M12 1v22M1 12h22M4.2 4.2l15.6 15.6M19.8 4.2 4.2 19.8" stroke="currentColor" stroke-width="1.4"/><path d="M12 5.5l4.6 1.9 1.9 4.6-1.9 4.6-4.6 1.9-4.6-1.9L5.5 12l1.9-4.6z M12 9l2.1.9.9 2.1-.9 2.1-2.1.9-2.1-.9L9 12l.9-2.1z" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  spider: '<ellipse cx="12" cy="14" rx="3.6" ry="4.4"/><circle cx="12" cy="8" r="2.4"/><path d="M9 12 4 8 2 3M9 14H3.5L1.5 11M9 16l-5 3-1.5 3M15 12l5-4 2-5M15 14h5.5l2-3M15 16l5 3 1.5 3" stroke="currentColor" stroke-width="1.5" fill="none"/>',
  book: '<path d="M2 4c3-1 6.5-.6 9.2 1.3V21C8.5 19.2 5 18.8 2 19.8z"/><path d="M22 4c-3-1-6.5-.6-9.2 1.3V21c2.7-1.8 6.2-2.2 9.2-1.2z"/>',
  mask: '<path d="M2 6c3.5 0 6.5-1 10-3 3.5 2 6.5 3 10 3v4c0 6-4.5 10.5-10 12C6.5 20.5 2 16 2 10z"/><path d="M5.5 10c1.5-1.2 3.5-1.2 5 0-1.5 1.4-3.5 1.4-5 0zM13.5 10c1.5-1.2 3.5-1.2 5 0-1.5 1.4-3.5 1.4-5 0z" fill="#0f0d12"/>',
  ledger: '<path d="M5 2h12l2 2v18H5z"/><path d="M8 7h8M8 10.5h8M8 14h5" stroke="#0f0d12" stroke-width="1.6"/><path d="M14 15l2.5 2.5L22 12" stroke="currentColor" stroke-width="2.2" fill="none"/>',
  wing: '<path d="M2 18c2.5-8 9-14 20-15-1 3-3 5-6 6.5 1.5.2 2.8 0 4-.5-1.6 2.6-4 4.2-7 4.8 1.2.4 2.5.4 3.8.1C14.5 17 9 19 2 18z"/>',
  sandal: '<path d="M3 17c4 0 8-1.5 11-4l2 1.5L22 13v4c-3 2.5-12 3-19 3z"/><path d="M9 13C10 8 14 5 21 4c-1.5 2-3 3.4-5 4.3 1.3.3 2.6.2 3.8-.3-1.6 2.3-4 3.6-6.8 4z"/>',
  coin: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="7" fill="none" stroke="#0f0d12" stroke-width="1.4"/><path d="M8 15c1-3 2-5 4-8 2 3 3 5 4 8" stroke="#0f0d12" stroke-width="1.8" fill="none"/>',
  road: '<path d="M8 2h8l6 20H2z"/><path d="M11.2 4h1.6v3h-1.6zM11 9.5h2v3.5h-2zM10.6 15.5h2.8V20h-2.8z" fill="#0f0d12"/>',
  caduceus: '<path d="M11 3h2v19h-2z"/><path d="M12 2.5 6 6l6-1 6 1z"/><path d="M8 9c4 1 4 3 4 3s0 2 4 3-4 3-4 3M16 9c-4 1-4 3-4 3s0 2-4 3 4 3 4 3" stroke="currentColor" stroke-width="2" fill="none"/>',
  arrow: '<path d="M2 21 17.5 5.5" stroke="currentColor" stroke-width="2.4"/><path d="M22 1l-2 8-6-6z"/><path d="M2 21l1-5 2 2M2 21l5-1-2-2"/>',
  arrows: '<path d="M2 22 14 10M6 22 18 10M10 22l12-12" stroke="currentColor" stroke-width="1.8"/><path d="M17 7l-1 5-4-4zM21 7l-1 5-4-4z"/><path d="M22 2l-1 6-5-5z"/>',
  eye: '<path d="M1 12c3-5 6.5-7.5 11-7.5S20 7 23 12c-3 5-6.5 7.5-11 7.5S4 17 1 12z"/><circle cx="12" cy="12" r="4.4" fill="#0f0d12"/><circle cx="12" cy="12" r="2"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 0v4M12 20v4M0 12h4M20 12h4M3.5 3.5l2.8 2.8M17.7 17.7l2.8 2.8M3.5 20.5l2.8-2.8M17.7 6.3l2.8-2.8" stroke="currentColor" stroke-width="2.2"/>',
  ninesuns: '<circle cx="12" cy="13" r="5"/><circle cx="3.5" cy="6" r="1.8"/><circle cx="8" cy="3" r="1.8"/><circle cx="16" cy="3" r="1.8"/><circle cx="20.5" cy="6" r="1.8"/><path d="M2 22 22 4" stroke="#0f0d12" stroke-width="2.4"/><path d="M2 22 22 4" stroke="currentColor" stroke-width="1"/>',
  jade: '<path d="M12 1l9 5v12l-9 5-9-5V6z"/><path d="M12 6l4.5 2.5v7L12 18l-4.5-2.5v-7z" fill="#0f0d12"/><path d="M12 8.5l2.5 1.4v4.2L12 15.5l-2.5-1.4V9.9z"/>',
  lance: '<path d="M3 21 16 8" stroke="currentColor" stroke-width="2.6"/><path d="M23 1l-3.5 10-6.5-6.5z"/><circle cx="20" cy="4" r="4" fill="none" stroke="currentColor" stroke-width="1.2"/>',
  wind: '<path d="M2 8h12a3 3 0 1 0-3-3M2 13h17a3 3 0 1 1-3 3M2 18h8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  lion: '<path d="M12 1l2.2 2.6 3.4-.6.4 3.4 3 1.8-1.6 3 1.6 3-3 1.8-.4 3.4-3.4-.6L12 23l-2.2-2.6-3.4.6-.4-3.4-3-1.8 1.6-3-1.6-3 3-1.8.4-3.4 3.4.6z"/><path d="M8 9.5c0-2 1.8-3.2 4-3.2s4 1.2 4 3.2v3c0 2.6-1.8 4.6-4 4.6s-4-2-4-4.6z" fill="#0f0d12"/><circle cx="10.3" cy="10.8" r=".9"/><circle cx="13.7" cy="10.8" r=".9"/><path d="M11 13.5h2l-1 1.2z"/>',
  plague: '<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="3" fill="#0f0d12"/><path d="M12 1v5M5 4l2.5 4M19 4l-2.5 4" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="1.8" r="1.6"/><circle cx="4.5" cy="3.5" r="1.6"/><circle cx="19.5" cy="3.5" r="1.6"/>',
  mirror: '<circle cx="12" cy="10" r="8.5"/><circle cx="12" cy="10" r="6" fill="#0f0d12"/><path d="M8.5 9.5l3.5-3.5 1 1L9.5 10.5z"/><path d="M10 18.5h4V23h-4z"/>',
  regalia: '<path d="M2 8l4.5 3L12 3l5.5 8L22 8l-2 11H4z"/><circle cx="12" cy="14" r="2" fill="#0f0d12"/>',
  cave: '<path d="M1 22 7 7l5-5 5 5 6 15z"/><path d="M7 22c0-5 2-8.5 5-8.5s5 3.5 5 8.5z" fill="#0f0d12"/><path d="M12 16.5v-3M9.5 17.5l-1.5-1.5M14.5 17.5l1.5-1.5" stroke="currentColor" stroke-width="1.4"/>',
  sakura: '<path d="M12 2c1.5 2.5 1.5 5 0 7-1.5-2-1.5-4.5 0-7zM21.5 9c-1.2 2.7-3.5 4-6 3.7.9-2.3 3.3-3.6 6-3.7zM18 21c-2.6-1-3.9-3.3-3.6-5.8 2.4.8 3.7 3.2 3.6 5.8zM6 21c-.1-2.6 1.2-5 3.6-5.8.3 2.5-1 4.8-3.6 5.8zM2.5 9c2.7.1 5.1 1.4 6 3.7-2.5.3-4.8-1-6-3.7z"/><circle cx="12" cy="12.5" r="2.2"/>',
  chalice: '<path d="M4 2h16c0 6-3 9.5-6.5 10.3V18H17v3H7v-3h3.5v-5.7C7 11.5 4 8 4 2z"/><path d="M6.3 4h11.4c-.4 3-2 5-5.7 5S6.7 7 6.3 4z" fill="#0f0d12"/>',
  grapes: '<circle cx="9" cy="9" r="3"/><circle cx="15" cy="9" r="3"/><circle cx="12" cy="13.5" r="3"/><circle cx="6.5" cy="13.5" r="2.6"/><circle cx="17.5" cy="13.5" r="2.6"/><circle cx="9" cy="18" r="2.8"/><circle cx="15" cy="18" r="2.8"/><path d="M12 6c0-2 1-4 4-5" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  masks: '<path d="M2 4c2.5.5 5 .2 8-1.5V11c0 3.5-1.8 6-4 7-2.2-1-4-3.5-4-7z"/><path d="M12 7c2.8 1.5 5.6 1.8 10 1v6.5c0 4-2.2 6.8-5 8-2.8-1.2-5-4-5-8z"/><path d="M4 9l2-1 2 1M14.5 13.5l2.2 1.4 2.3-1.4" stroke="#0f0d12" stroke-width="1.3" fill="none"/><path d="M4.5 13.5c1-.8 2-.8 3 0M14.5 17.5c1.5 1 3 1 4.5 0" stroke="#0f0d12" stroke-width="1.3" fill="none"/>',
  hook: '<path d="M14 1h3v11.5C17 18 13.5 22 9 22S1.5 18.5 2.5 13l2.9.6C4.8 17 6.6 19 9 19s5-2.6 5-6.5z"/><path d="M2.5 13l-1-3.5 4 2.6z"/>',
  flame: '<path d="M12 1c4.5 4.5 7.5 8 7.5 12.5A7.5 7.5 0 0 1 4.5 13.5c0-2.7 1.2-4.8 3-6.5.2 2.5 1.2 3.8 2.6 4.3C10 7.5 10.5 4 12 1z"/><path d="M12 12c2 2 3 3.4 3 5a3 3 0 0 1-6 0c0-1.6 1-3 3-5z" fill="#0f0d12"/>',
  island: '<path d="M1 18c3-1 5.5-1 8 0s5 1 8 0 4.5-1 6 0v4H1z"/><path d="M5 17c1.5-4 5-6.5 10-6.5 2.8 0 5 1 6 2.5L19 17z"/><path d="M13 11c0-3 1-6 3-8M16 3c-2 0-4 1-5 2.5M16 3c1.5.5 2.8 1.6 3.5 3.2M16 3c-.5 1.5-.4 3 .2 4.3" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  star: '<path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z"/>',
  feather: '<path d="M20 2C11 3 5 9 4 18l-2 4 3.5-2.5C14.5 18.5 20.5 12 20 2z"/><path d="M5.5 19.5 16 7" stroke="#0f0d12" stroke-width="1.4"/><path d="M8 13.5l4 .5M10.5 10.3l4 .5" stroke="#0f0d12" stroke-width="1"/>',
  feathers: '<path d="M8 1C3 4 1.5 9 3 15l-1 4 2.5-3C9 13 10 7 8 1z"/><path d="M16 4c-4 3-5 8-3.5 13l-1 4 2.5-2.8C18 16 19 10 16 4z"/><path d="M21 9c-2 2.4-2.3 6-.8 9l-.5 3 1.6-2c2.3-2.4 2.2-6.4-.3-10z"/>',
  serpent: '<path d="M20 4c-4 0-6 2-6 5s4 3.5 4 7-3 6-8 6-8-3-8-6h3c0 1.7 2.2 3 5 3s5-1.3 5-3-4-3-4-7 3.5-8 9-8z"/><path d="M19.5 1.5 23 3l-3 2.2z"/><path d="M2 16l-1.5 3M5 16l1 3" stroke="currentColor" stroke-width="1.4"/>',
  lantern: '<path d="M9 2h6v3H9z"/><path d="M6.5 5h11v14h-11z"/><path d="M8 22h8v-3H8z"/><path d="M12 8c-2.2 0-3.5 1.6-3.5 3.6 0 1.2.6 2.2 1.5 2.8v2.1h4v-2.1c.9-.6 1.5-1.6 1.5-2.8C15.5 9.6 14.2 8 12 8z" fill="#0f0d12"/><circle cx="10.7" cy="11.5" r=".9"/><circle cx="13.3" cy="11.5" r=".9"/>',
  scales: '<path d="M11 3h2v17h-2zM6 20h12v2H6z"/><path d="M2 6h20v2H2z"/><path d="M5 8 1.5 15h7zM19 8l-3.5 7h7z"/><path d="M1.5 15c0 1.8 1.6 3 3.5 3s3.5-1.2 3.5-3zM15.5 15c0 1.8 1.6 3 3.5 3s3.5-1.2 3.5-3z"/>',
  hut: '<path d="M2 11 12 3l10 8h-3v6H5v-6z"/><path d="M10 12h4v5h-4z" fill="#0f0d12"/><path d="M8 17l-2 3-3 1M8 17l0 4M16 17l2 3 3 1M16 17l0 4" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  rot: '<path d="M2 17c3-1 4-4 6-4s2.5 3 4 3 2-4 4-4 3 3 6 4v5H2z"/><circle cx="7" cy="7" r="2"/><circle cx="12.5" cy="4.5" r="1.6"/><circle cx="17" cy="8" r="2.4"/><circle cx="10.5" cy="9.5" r="1.1"/>',
  hair: '<path d="M4 21C9 15 6 9 12 4M9 21c3-4 2-9 6-13M14 21c2-3 2-6 5-9" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="12.5" cy="3.5" r="2"/>',
  cloud: '<path d="M6 19a5 5 0 0 1-.6-10A6.5 6.5 0 0 1 18 7.5a5.8 5.8 0 0 1 .5 11.5z"/><path d="M5 15c2-1 4-1 5.5 0s3.5 1 5.5 0" stroke="#0f0d12" stroke-width="1.4" fill="none"/>',
  army: '<circle cx="6" cy="8" r="2.6"/><circle cx="12" cy="5.5" r="2.6"/><circle cx="18" cy="8" r="2.6"/><path d="M2 21c0-5 1.8-9 4-9s4 4 4 9zM8 21c0-6 1.8-11 4-11s4 5 4 11zM14 21c0-5 1.8-9 4-9s4 4 4 9z"/><path d="M4 4.5l2-2 2 2M10 2l2-1.5L14 2M16 4.5l2-2 2 2" stroke="currentColor" stroke-width="1.2" fill="none"/>',
  staff: '<path d="M3.5 22 20.5 2" stroke="currentColor" stroke-width="3"/><path d="M1.5 19.5l4 4M18 0l5 4.5" stroke="currentColor" stroke-width="3.4"/>',
  storm: '<path d="M6 13a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 17 3.5a5 5 0 0 1 .5 9.5z"/><path d="M11 12l-3 6h3l-2 5 6-8h-3l2-3z"/>',
  crown: '<path d="M2 8l5 4 5-8 5 8 5-4-2 11H4z"/><path d="M4 20h16v2.5H4z"/>',
  hand: '<path d="M7 22v-5L3.5 12.5c-.8-1 .2-2.5 1.5-1.8L8 13V4a1.5 1.5 0 0 1 3 0v6h.5V2.5a1.5 1.5 0 0 1 3 0V10h.5V4a1.5 1.5 0 0 1 3 0v7h.5V7a1.5 1.5 0 0 1 3 0v8c0 3.5-2.5 7-7 7z"/>',
  sickle: '<path d="M20 3C12 2 4.5 7 4.5 14c0 2 .5 3.5 1.5 4.5L4 22h3l1.5-3C7.5 17 7.5 15 8 13 9.5 8 14 5 20 3z"/>',
  web2: '<path d="M2 2h20v20H2z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2 2 22 22M22 2 2 22M12 2v20M2 12h20" stroke="currentColor" stroke-width="1.2"/><circle cx="12" cy="12" r="3.4"/>',
  footsteps: '<ellipse cx="7" cy="16" rx="3" ry="4.6" transform="rotate(-12 7 16)"/><ellipse cx="16" cy="8" rx="3" ry="4.6" transform="rotate(12 16 8)"/><path d="M4 22.5l5 0M13 14.5h5" stroke="currentColor" stroke-width="1.6"/>',
  wave: '<path d="M1 14c3-4 6-4 8 0s5 4 7 0 5-4 7 0v8H1z"/><path d="M1 8c3-4 6-4 8 0s5 4 7 0 5-4 7 0" stroke="currentColor" stroke-width="2" fill="none"/>',
};
// Which symbol each ability gets (Blessings, Ascension options and passives).
const A = {
  // Shango
  'Spark of the Oshe': 'spark', 'Batá Warbeat': 'drum', 'Wrath of the Double Axe': 'dblaxe', 'Call of the Storm Court': 'storm', 'Rhythm of the Batá': 'bolt',
  // Týr
  'Oathbinder': 'shieldrune', 'Hold the Line': 'wall', "Fenrir's Binding": 'chain', "Einherjar's Return": 'helm', 'The Bound Hand': 'wolf',
  // Baron Samedi
  'Chalk Vèvè': 'veve', 'Sip of Kleren': 'bottle', 'Night of the Ghede': 'rise', "Ghede's Banquet": 'feast', 'Toll of the Crossroads': 'tophat',
  // Hecate
  'Triple Moon': 'moons', "Witch's Cauldron": 'cauldron', 'Night of the Three Ways': 'threeways', 'Torchlight': 'torch', 'Queen of the Crossroads': 'key',
  // Anansi
  'Web Snare': 'web', 'Tall Tale': 'book', 'Keeper of All Stories': 'mask', "Weaver's Ledger": 'ledger', "Spider's Web": 'spider',
  // Hermes
  'Winged Sandals': 'sandal', 'Toll of Charon': 'coin', "Psychopomp's Road": 'road', 'Swift Exchange': 'footsteps', "Messenger's Haste": 'caduceus',
  // Hou Yi
  'Sunpiercer Shot': 'arrow', 'Eagle Eye': 'eye', 'The Ninth Sun Falls': 'ninesuns', 'Jade Rampart': 'jade', 'Slayer of Suns': 'arrows',
  // Sekhmet
  'Solar Lance': 'lance', 'Scorching Sirocco': 'wind', 'Wrath of the Lioness': 'lion', 'Breath of Plague': 'plague', 'Bloodlust of Ra': 'sun',
  // Amaterasu
  'Mirror Ward': 'mirror', 'Sacred Regalia': 'regalia', 'Return from the Cave': 'cave', 'Patience of Heaven': 'sakura', 'Light of Takamagahara': 'sun',
  // Dionysus
  'Chalice of Ambrosia': 'chalice', 'Velvet Intoxication': 'grapes', 'The Grand Bacchanal': 'masks', 'Endless Revel': 'feast', 'House Pour': 'bottle',
  // Māui
  'Hook & Drag': 'hook', 'Stolen Fire': 'flame', 'Te Ika-a-Māui': 'island', 'Thief of Fire': 'hand', "Trickster's Feats": 'wave',
  // Quetzalcoatl
  'Morning Star': 'star', 'Jade Plume': 'feather', 'Return of the Plumed Serpent': 'serpent', 'Rain of Feathers': 'feathers', 'Feathered Wind': 'wind',
  // Baba Yaga
  'Skull-Lantern Glare': 'lantern', 'Faustian Trade': 'scales', 'The Hut Awakens': 'hut', 'Rot of the Hut': 'rot', 'The Price of a Bargain': 'sickle',
  // Sun Wukong
  'Pluck a Hair': 'hair', 'Somersault Cloud': 'cloud', 'Army of the Great Sage': 'army', 'Hair Storm': 'storm', '72 Tricks': 'staff',
};
function abilIcon(name, color, size, bg) {
  const k = A[name] || 'spark';
  return `<svg class="ab" viewBox="0 0 24 24" width="${size}" height="${size}" style="color:${color};display:block" fill="currentColor" aria-label="${name}">${(G[k] || G.spark).replace(/#0f0d12/g, bg || '#0f0d12')}</svg>`;
}
root.ABIL = { G, A, icon: abilIcon };
})(typeof window !== 'undefined' ? window : globalThis);
