// Each entry writes a point into the same 25 × 25 phosphor grid. Delay is
// the arrival of that icon's light front, not the DOM insertion order.
function glyph(draw) {
  const points = new Map();
  const dot = (x, y, delay, tone = 1) => {
    const id = y * 25 + x;
    const previous = points.get(id);
    if (!previous || delay < previous[2]) points.set(id, [x, y, delay, Math.max(tone, previous?.[3] ?? 0)]);
  };
  const chain = (vertices, start, pace = 8, tone = 1) => {
    let delay = start;
    for (let i = 1; i < vertices.length; i++) {
      const [x, y] = vertices[i - 1], [xx, yy] = vertices[i];
      const steps = Math.max(Math.abs(xx - x), Math.abs(yy - y));
      for (let n = 0; n < steps; n++) {
        dot(Math.round(x + (xx - x) * n / steps), Math.round(y + (yy - y) * n / steps), delay, tone);
        delay += pace;
      }
    }
    dot(...vertices.at(-1), delay, tone);
  };
  const star = (x, y, delay) => {
    dot(x, y, delay);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) dot(x + dx, y + dy, delay + 22, .62);
  };
  draw(dot, chain, star);
  return [...points.values()];
}

export const pixelIcons = {
  growth: glyph((dot, line, star) => {
    // The middle bar starts early, while the trend lights from two junctions.
    for (const [x, height, start] of [[4, 4, 55], [10, 7, 9], [16, 10, 81]]) {
      for (let h = 0; h < height; h++) {
        for (let c = 0; c < 3; c++) {
          const stagger = (x * 7 + h * 5 + c * 11) % 23;
          dot(x + c, 21 - h, start + h * 13 + stagger, c === 0 ? .55 : .86);
        }
      }
    }
    line([[3, 23], [21, 23]], 32, 7, .29);
    line([[3, 14], [8, 9], [12, 12]], 55, 16);
    line([[12, 12], [16, 8], [21, 3]], 115, 15);
    line([[16, 3], [21, 3], [21, 8]], 215, 8, .97);
    dot(10, 4, 32, .41);
    star(4, 5, 245);
    dot(22, 17, 302, .57); dot(23, 12, 171, .37);
  }),
  search: glyph((dot, line) => {
    line([[8, 4], [13, 4], [17, 8], [17, 13], [13, 17], [8, 17], [4, 13], [4, 8], [8, 4]], 0, 7);
    line([[15, 15], [21, 21]], 167, 14, .92);
    line([[16, 15], [22, 21]], 182, 14, .68);
    line([[6, 8], [8, 6], [11, 6]], 92, 10, .45);
    line([[14, 8], [15, 10], [15, 12]], 144, 11, .33);
    line([[7, 12], [9, 14], [12, 14]], 215, 8, .36);
  }),
  build: glyph((dot, line, star) => {
    // Opposite edges of the lid meet, then the two faces fold down.
    line([[12, 3], [3, 7], [12, 12]], 0, 7);
    line([[12, 3], [21, 7], [12, 12]], 38, 6);
    line([[3, 7], [3, 17], [12, 22]], 79, 6);
    line([[21, 7], [21, 17], [12, 22]], 127, 6);
    line([[12, 12], [12, 22]], 146, 10);
    line([[8, 5], [17, 9], [17, 13]], 174, 9, .61);
    line([[5, 12], [5, 16], [9, 18]], 229, 8, .33);
    line([[14, 19], [19, 16], [19, 12]], 242, 7, .29);
    star(21, 3, 295); dot(2, 20, 346, .62);
  }),
  collabs: glyph((dot, line) => {
    line([[3, 7], [5, 5], [19, 5], [21, 7], [21, 15], [19, 17]], 0, 7);
    line([[3, 7], [3, 15], [5, 17], [7, 17], [7, 21], [12, 17], [19, 17]], 45, 8);
    line([[5, 9], [5, 8], [6, 7], [11, 7]], 92, 8, .39);
    line([[14, 15], [18, 15], [19, 14]], 213, 9, .34);
    for (const [x, delay] of [[8, 159], [12, 182], [16, 205]]) {
      dot(x, 11, delay, .88);
      dot(x + 1, 11, delay + 8, .53);
    }
  }),
  stream: glyph((dot, line, star) => {
    // Scan down the screen, then light the play symbol from its centre.
    for (let x = 3; x <= 19; x++) {
      dot(x, 6, (x - 3) * 4);
      dot(x, 19, 170 + (19 - x) * 5);
    }
    for (let y = 7; y < 19; y++) {
      dot(3, y, (y - 6) * 12);
      dot(19, y, 42 + (y - 6) * 10);
    }
    line([[19, 10], [22, 8], [22, 17], [19, 15]], 137, 7, .78);
    for (const [y, start] of [[9, 62], [12, 116], [16, 168]]) {
      dot(5, y, start, .48); dot(7, y, start + 16, .25);
    }
    line([[10, 9], [10, 16], [15, 12], [10, 9]], 185, 7);
    line([[11, 12], [13, 12]], 158, 10, .78);
    star(20, 3, 306); dot(6, 22, 355, .58);
  }),
  coffee: glyph((dot, line, star) => {
    // Warm the cup at its base and let three steam curls rise out of turn.
    line([[7, 20], [4, 17], [4, 11], [17, 11]], 4, 7);
    line([[7, 20], [14, 20], [17, 17], [17, 11]], 47, 7);
    line([[17, 12], [20, 12], [21, 13], [21, 16], [19, 18], [17, 18]], 104, 7, .90);
    line([[3, 22], [21, 22]], 48, 6, .69);
    line([[6, 13], [6, 16], [8, 18]], 138, 11, .38);
    line([[6, 12], [15, 12]], 155, 6, .32);
    line([[12, 9], [10, 7], [12, 5], [11, 2]], 135, 14, .94);
    line([[8, 9], [6, 7], [7, 5], [7, 3]], 183, 15, .81);
    line([[16, 9], [14, 7], [15, 5], [15, 3]], 206, 12, .73);
    star(20, 6, 289); dot(3, 8, 334, .50);
  }),
};

export const tipIcons = [
  pixelIcons.coffee,
  glyph((dot, line, star) => {
    // Lunch is a burger held above the same pixel baseline.
    line([[3, 11], [4, 8], [7, 5], [16, 5], [20, 8], [21, 11], [3, 11]], 4, 6);
    line([[3, 15], [6, 14], [9, 15], [12, 14], [15, 15], [18, 14], [21, 15]], 105, 7, .82);
    line([[3, 18], [3, 20], [6, 22], [18, 22], [21, 20], [21, 18], [3, 18]], 166, 6);
    line([[5, 16], [19, 16]], 195, 6, .25);
    dot(8, 8, 172, .65); dot(12, 7, 181, .82); dot(16, 8, 190, .7);
    star(21, 4, 313);
  }),
  glyph((dot, line, star) => {
    // Dinner uses a plate with an offset fork and knife.
    line([[10, 5], [16, 5], [20, 8], [21, 12], [20, 16], [16, 20], [10, 20],
      [6, 16], [5, 12], [6, 8], [10, 5]], 6, 7);
    line([[11, 8], [15, 8], [18, 11], [18, 14], [15, 17], [11, 17], [8, 14], [8, 11], [11, 8]], 136, 5, .76);
    line([[2, 5], [2, 11], [3, 13], [3, 21]], 145, 8);
    line([[4, 5], [4, 10], [3, 13]], 197, 8, .83);
    line([[23, 5], [22, 8], [22, 13], [23, 14], [23, 21]], 192, 8);
    line([[11, 11], [14, 10], [15, 12], [13, 14]], 218, 10, .39);
    star(22, 3, 309);
  }),
  glyph((dot, line) => {
    // Uneven rays light outward from the centre of the burst.
    const rays = [
      [12, 2], [17, 3], [20, 6], [23, 10], [21, 14], [21, 19],
      [16, 22], [11, 21], [6, 22], [4, 17], [2, 12], [4, 7], [8, 4],
    ];
    for (const [i, [x, y]] of rays.entries()) {
      const startX = Math.round(12 + (x - 12) * .24);
      const startY = Math.round(12 + (y - 12) * .24);
      line([[startX, startY], [x, y]], 40 + ((i * 7) % rays.length) * 17, 10, i % 3 === 0 ? .8 : 1);
    }
    dot(12, 12, 0);
    dot(11, 12, 18, .83);
    dot(12, 13, 30, .83);
  }),
];
