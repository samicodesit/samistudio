const sample = document.querySelector('.caption-sample');
const button = sample.querySelector('#sample-use');
const cueEnd = sample.querySelector('#sample-cue-end');
const status = sample.querySelector('#sample-status');
const originalEnd = cueEnd.textContent;
const originalStatus = status.textContent;

button.hidden = false;
button.addEventListener('click', () => {
  const used = sample.classList.toggle('caption-sample-used');
  cueEnd.textContent = used ? '00:00:08,100' : originalEnd;
  status.textContent = used ? 'Overlap cleared. Cue 03 ends at 00:00:08,100.' : originalStatus;
  button.textContent = used ? 'Undo change' : 'Use this change';
});
