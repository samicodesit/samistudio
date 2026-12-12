const icons = {
  walk: [
    'Walking shoe',
    '#ffead9',
    '#b35221',
    '<path d="M3 9.5V18q0 1.5 2 1.5h15q2 0 2-2v-1q0-2-2-2.5c-4-.7-6.5-3-9-8L8 9q-2 2-4 .2Z M3 16.3h19 M11 9l-1.6 1.6m4.2.1-1.8 1.8"/>',
  ],
  drop: [
    'Water',
    '#e0efff',
    '#266cbb',
    '<path d="M12 2C10 6 5 10 5 14a7 7 0 1 0 14 0c0-4-5-8-7-12ZM8.5 14q0 2.5 2.5 3.2"/>',
  ],
  book: [
    'Book',
    '#e6f4e3',
    '#327249',
    '<path d="M12 7Q8 4 2 5v14q5-1.5 10 1 5-2.5 10-1V5q-6-1-10 2Zm0 0v13"/>',
  ],
  moon: [
    'Moon',
    '#eee8ff',
    '#7350b3',
    '<path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14ZM17 3v6m-3-3h6"/>',
  ],
  lift: [
    'Dumbbell',
    '#ffe6e7',
    '#b83e49',
    '<g transform="rotate(-40 12 12)"><path d="M1 12h2m4 0h10m4 0h2"/><rect x="3" y="6" width="4" height="12" rx="1"/><rect x="17" y="6" width="4" height="12" rx="1"/></g>',
  ],
  pen: ['Pencil', '#fff0cf', '#956008', '<path d="M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20Zm11-15 4 4"/>'],
  sun: [
    'Sun',
    '#d9f4f1',
    '#137568',
    '<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  ],
  target: [
    'Target',
    '#ebeceb',
    '#535452',
    '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1"/>',
  ],
};
export const symbols = Object.keys(icons);
export function icon(name) {
  const [label, bg, ink, path] = icons[name] || icons.target;
  return `<span class="icon" aria-hidden="true" style="background:${bg};color:${ink}"><svg viewBox="0 0 24 24">${path}</svg></span>`;
}
export const label = (name) => icons[name][0];
export const check = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
export const pencil = '<svg class="edit" viewBox="0 0 24 24">' + icons.pen[3] + '</svg>';
