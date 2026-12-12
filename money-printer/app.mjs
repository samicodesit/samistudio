const receipts = [
  [0, "No customers yet.", "Churn is looking great."],
  [10, "Mum subscribed.", "She’s very proud of you."],
  [20, "Dad signed up too.", "Same bank account."],
  [120, "Ten new customers.", "Mum found the family chat."],
  [110, "Dad cancelled.", "He’s using Mum’s login."],
  [610, "Your dentist bought 50 seats.", "You still owe him €600."],
  [2610, "A startup bought 200 seats.", "They have six employees."],
  [5000, "The elves signed up.", "Just the night shift."],
  [9990, "The day shift joined too.", "One customer short."],
  [10000, "Dad’s back.", "He forgot Mum’s password."]
];

const select = selector => document.querySelector(selector);
const print = select("#print");
const sound = select("#sound");
const share = select("#share");
const paper = select(".paper-shadow");
const status = select('[role="status"]');
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let index = 0;
let muted = false;
let context;
let shareReset;
let releaseKey;
try { muted = localStorage.getItem("money-printer.mute") === "yes" } catch {}

function updateSound() {
  sound.setAttribute("aria-pressed", String(!muted));
  sound.querySelector("span").textContent = muted ? "Sound off" : "Sound on";
}

function playPrinter() {
  if (muted || !window.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") context.resume().catch(() => {});
    const t = context.currentTime;
    const length = reduce.matches ? .07 : .46;
    const buffer = context.createBuffer(1, context.sampleRate * length, context.sampleRate);
    const audio = buffer.getChannelData(0);
    for (let i = 0; i < audio.length; i++) {
      const s = i / context.sampleRate;
      const click = Math.exp(-s * 125) + (s > length - .04 ? .65 * Math.exp(-(s - length + .04) * 110) : 0);
      const motor = s < .08 ? 0 : Math.pow(Math.sin(s * Math.PI * 44), 4);
      const tone = Math.sin(2 * Math.PI * (365 * s + 185 * s * s));
      audio[i] = (Math.random() - .5) * (.44 * click + .06 * motor) +
        Math.sin(s * 1050) * click * .16 + tone * motor * .032;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();
  } catch { /* Printing works without audio. */ }
}

function render() {
  const [amount, first, second] = receipts[index];
  const final = index === receipts.length - 1;
  const total = "€" + amount.toLocaleString("en-US");
  select(".total").textContent = total;
  select(".story p:first-child").textContent = first;
  select(".story p:last-child").textContent = second;
  select(".serial").textContent = final ? "ACTUAL REVENUE €0" : "MP-" + String(index).padStart(4, "0");
  select(".progress div").style.width = (amount / 100) + "%";
  paper.classList.toggle("complete", final);
  print.textContent = final ? "Start over" : "Print money";
  status.textContent = total + " imaginary monthly recurring revenue. " + first + " " + second;
}

function advance() {
  const animate = !reduce.matches && paper.animate;
  select(".offcut")?.remove();
  paper.getAnimations().forEach(animation => animation.cancel());
  let old;
  if (animate) {
    old = paper.cloneNode(true);
    old.classList.add("offcut");
    old.setAttribute("aria-hidden", "true");
  }
  index = (index + 1) % receipts.length;
  render();
  playPrinter();
  if (!animate) return;
  print.classList.add("down");
  clearTimeout(releaseKey);
  releaseKey = setTimeout(() => print.classList.remove("down"), 105);
  paper.before(old);
  old.animate([
    { transform: "translateY(0)", opacity: 1 },
    { transform: "translateY(14%) rotate(3deg)", opacity: .8, offset: .49 },
    { transform: "translateY(75%) rotate(9deg)", opacity: 0 }
  ], { duration: 320, fill: "forwards" }).onfinish = () => old.remove();
  paper.animate([
    { transform: "translateY(-101%)", easing: "steps(16,end)" },
    { transform: "translateY(0)" }
  ], { duration: 365, delay: 75, fill: "backwards" });
}

print.addEventListener("click", advance);
document.addEventListener("keydown", event => {
  if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey ||
      (event.target !== document.body && event.target !== print)) return;
  event.preventDefault();
  if (!event.repeat) advance();
});
sound.addEventListener("click", () => {
  muted = !muted;
  updateSound();
  try { localStorage.setItem("money-printer.mute", muted ? "yes" : "no") } catch {}
});

share.addEventListener("click", async () => {
  const url = document.querySelector('link[rel="canonical"]').href;
  const text = index === 0 ? "€10k MRR by Christmas. How hard can it be?" :
    "I just printed " + select(".total").textContent + " in imaginary MRR.";
  if (navigator.share) {
    try {
      await navigator.share({ title: "Money Printer", text, url });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    share.querySelector("span").textContent = "Link copied";
    status.textContent = "Link copied";
    clearTimeout(shareReset);
    shareReset = setTimeout(() => share.querySelector("span").textContent = "Share", 2200);
  } catch {
    share.querySelector("span").textContent = "Copy the page URL";
    clearTimeout(shareReset);
    shareReset = setTimeout(() => share.querySelector("span").textContent = "Share", 3500);
  }
});
updateSound();
render();
