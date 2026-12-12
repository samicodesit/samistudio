// Drawings share the coffee mug's paper white, the cat's ink and the banner's yellow.
const icons = {
  walk: [
    'Walking shoe',
    `<path d="M5 22l7 1M2 28l7 1m-4 5 3 .3"/>
     <g transform="rotate(12 27 30)">
       <path fill="var(--lemon)" d="M12 38q-1-8 1-17 1-3 3-1 6 6 10-3 1-2 3 0c3 7 7 10 13 10q8 0 8 8l-1 3q-16 4-37 0Z"/>
       <path fill="#fffdf3" d="M12 34q21 3 38-1l-.5 5c-10 3-25 4-38 1Z"/>
       <path d="m31 21-4 3m9 0-5 4M14 28q6 0 7 6M28 16c-6-4-1-12 0-1 5-11 13-4 1 1"/>
     </g>`,
  ],
  drop: [
    'Water',
    `<g transform="rotate(-8 26 28)">
       <path fill="#fffdf3" d="M12 15q13-2 28 0l-3 32q-10 3-21 0Z"/>
       <path fill="#91d2e8" d="M14 27c9 5 17-9 25-2l-2 22q-9 3-21 0Z"/>
       <path stroke="#fffdf3" d="m20 33 .7 8"/>
     </g>
     <path d="M16 9 12 5M24 7V2m9 6 4-4"/>`,
  ],
  book: [
    'Book',
    `<g transform="rotate(-12 26 27)">
       <path fill="currentColor" d="M8 11q0-4 6-4l26 1v36L12 45q-4 0-4-5Z"/>
       <path fill="#fffdf3" d="M39 36q-2 3 0 8l-26 1c-6 0-6-9 0-9Z"/>
       <path fill="var(--lemon)" d="M8 40V12q0-5 6-5l26 1v28H14q-5 0-6 4Z"/>
       <path d="M14 8v27m6-19h14M21 21h8"/>
       <path fill="#fffdf3" d="m24 40 7-.2v11l-4-3-4 3Z"/>
     </g>`,
  ],
  moon: [
    'Moon',
    `<path fill="var(--lemon)" d="M29 6C1 5-4 46 25 47q17 0 21-16C29 40 16 21 29 6Z"/>
     <path d="M10 26q3 4 7 0m-1 8 4 1m17-18 10-10H37m1 10h10"/>
     <path fill="currentColor" stroke="none" d="M34 20q0 6 6 6-6 1-6 7-1-6-6-7 5 0 6-6Z"/>`,
  ],
  lift: [
    'Dumbbell',
    `<g transform="rotate(-32 26 27)">
       <path fill="#fffdf3" d="M3 24h46v6H3Z"/>
       <path fill="currentColor" d="M5 18h6v18H5Zm36 0h6v18h-6Z"/>
       <path fill="var(--lemon)" d="M10 14h7v26h-7Zm25 0h7v26h-7Z"/>
     </g>
     <path d="m9 12-4-2m10-1-2-5m25 39 2 4m4-8 4 1"/>`,
  ],
  pen: [
    'Pencil',
    `<path fill="var(--lemon)" d="M7 46l3-14L35 6q3-3 8 2t2 8L19 42Z"/>
     <path fill="#fffdf3" d="m10 32 9 10-12 4Z"/>
     <path fill="currentColor" d="m7 46 1-6 5 4Z"/>
     <path d="m29 13 10 10M33 9l10 10m-9-.5-17 18M26 44q6-5 10-2t11-2"/>`,
  ],
  sun: [
    'Sun',
    `<path fill="var(--lemon)" d="M25 11c22-1 22 30 1 30-20 1-19-29-1-30Z"/>
     <path d="M24 5V2m11 5 2-4m6 11 4-3m-1 13 4-1m-5 11 4 2m-11 6 3 4m-14-1 1 5m-12-7-2 5m-5-9-5 3m1-14-3 1m6-13-5-2m11-5-3-5M20 24v2m11-2v2m-9 5q4 4 8-1"/>`,
  ],
  target: [
    'Target',
    `<path fill="#fffdf3" d="M35 12C16 1-3 22 8 39c11 18 42 5 34-17"/>
     <path fill="var(--lemon)" d="M30 19C18 12 9 26 16 35c8 9 22 0 17-10"/>
     <path d="M24 29 45 7m-25 18 7 7"/>
     <path fill="currentColor" d="m36 17 1-7 7-7v6l6 1-7 7Z"/>`,
  ],
};
export const symbols = Object.keys(icons);
export function icon(name) {
  const [, drawing] = icons[name] || icons.target;
  return `<span class="icon" aria-hidden="true"><svg viewBox="0 0 52 52">${drawing}</svg></span>`;
}
export const label = (name) => icons[name][0];
export const check = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
export const pencil = '<svg class="edit" viewBox="0 0 52 52" stroke-width="4">'+icons.pen[1]+'</svg>';
