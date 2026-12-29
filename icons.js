'use strict';

const shapes = {
  tower: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M1 22v-2h1V10L0 8V3h3v3h2V3h3v6l-2 2v3h2v-3h1V5l3-4 3 4v6h1v3h2v-3l-2-2V3h3v3h2V3h3v5l-2 2v10h1v2h-8v-4q0-2-3-3-3 1-3 3v4zM4 13v4h1v-4zm15 0v4h1v-4zM11 7v4h2V7z"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>',
  users:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2ZM16 4a4 4 0 0 1 0 7m2 3q4 1 4 7h-3"/>',
  book:'<path d="M12 6Q7 3 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14"/>',
  plus:'<path d="M5 12h14M12 5v14"/>', minus:'<path d="M5 12h14"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>', arrow:'<path d="m9 5 7 7-7 7"/>',
  focus:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="3"/>',
  star:'<path fill="currentColor" stroke="none" d="m12 0 3 7 6-4-3 7 6 2-6 2 3 7-6-4-3 7-3-7-6 4 3-7-6-2 6-2-3-7 6 4Z"/><path stroke="#ffffb1" d="M12 7v10M8 12h8"/>',
  skull:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M6 17c-8-3-5-16 6-16s14 13 6 16v5h-3v-3h-2v3h-2v-3H9v3H6Zm-1-7q0 7 6 3l-1-3Zm14 0h-5l-1 3q6 4 6-3Z"/>',
  bolt:'<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-13h-7Z"/>',
  heart:'<path fill="#cc3644" stroke="none" d="M1 6h2V4h2V2h5v2h4V2h5v2h2v2h2v8h-3v3h-3v2h-3v3h-4v-3H7v-2H4v-3H1Z"/><path stroke="none" fill="#ff5960" d="M1 6h2V4h2V2h5v2h4V2h5v2h2v6h-3v4h-3v2H6v-2H3v-3H1Z"/><path d="M5 9V6h4" stroke="#ffb49a" stroke-width="2.5" stroke-linecap="square"/>',
  sword:'<path d="M8 14 18 3l4-1-1 5-11 10M5 11l8 8m-6-2-5 5M2 20l2 2M14 15l6 6m-2-8-6 6M9 10 3 6 2 2l4 1 5 6"/>',
  magic:'<path d="m12 2 7 9-7 11-7-11Zm0 0-3 9 3 11 3-11Z M5 11h14M21 2v4m-2-2h4M3 16v4m-2-2h4"/>',
  speed:'<path d="m3 22 13-13M5 19l2-8 9-8a4 4 0 0 1 6 5l-3 4h-5l2 2-5 4Z"/>',
  bag:'<path d="M5 9q0-5 7-5t7 5l1 10q0 2-2 2H6q-2 0-2-2Zm4-5q0-4 6 0M5 10q7 4 14 0m-8 2v3h2v-3M8 21v-4h8v4"/>',
  pin:'<path d="M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="2.5"/>',
  scroll:'<path d="M6 3h14q-3 0-3 4v11q0 3-3 3H4m13-13h5V6q0-3-2-3M6 3Q4 3 4 6v10m10 5q-3 0-3-5H2q0 5 3 5M8 8h5m-5 4h4"/>',
  map:'<path d="m2 5 7-3 7 3 6-3v17l-6 3-7-3-7 3ZM9 2v17m7-14v17"/>',
  cards:'<rect x="10" y="4" width="11" height="17" rx="2"/><path d="M7 5 2 7l4 14 2-1M15.5 9l2 3.5-2 3.5-2-3.5Z"/>',
  deck:'<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="3"/><path stroke-width="3" d="M8 8h.1m8 0h.1M8 16h.1m8 0h.1m-4-4h.1"/>',
  settings:'<path d="M3 5h4m4 0h10M3 12h11m4 0h3M3 19h6m4 0h8"/><circle cx="9" cy="5" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="11" cy="19" r="2"/>',
  shield:'<path d="m12 2 9 4v5c0 5-4 9-9 11-5-2-9-6-9-11V6Z"/><path d="m8 12 3 3 5-6"/>',
  flag:'<path d="M5 22V3m0 1c6-4 8 4 15 0v10c-7 4-9-4-15 0"/>',
  log:'<path d="M6 3h14v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm1 0v18m4-13h5m-5 4h5"/>',
  hour:'<path d="M5 2h14M5 22h14M7 2v5l5 5-5 5v5M17 2v5l-5 5 5 5v5"/>',
  check:'<path d="m4 12 5 5 11-11"/>', dot:'<path fill="currentColor" d="m12 7 5 5-5 5-5-5Z"/>',
  expand:'<path d="M14 3h7v7m0-7-8 8M3 14v7h7m-7 0 8-8"/>'
};
function icon(id,size = 18) {
  return `<svg class="icon ${id}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shapes[id]}</svg>`;
}
