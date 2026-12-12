export const delay = 9;
export const lead = 5;

// Vosk timestamps include previously submitted samples, including overlap.
export function wordTimes(words, previous = -Infinity) {
  const times = [];
  for (const {word, conf, start, end} of words) {
    if (word !== 'crypto' || conf < .85 || end - start < .22) continue;
    const time = start - Math.floor(start / 3.2) * 1.2;
    if (time - previous < .36) continue;
    times.push(time);
    previous = time;
  }
  return times;
}
