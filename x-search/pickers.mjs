const chevron = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5"/></svg>';
const tick = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.3 8.3 3 3L12.7 5"/></svg>';

export function mountPicker(select) {
  if (!HTMLElement.prototype.showPopover) return () => {};

  const label = select.labels[0].textContent;
  const trigger = document.createElement('button');
  const menu = document.createElement('div');
  menu.id = select.id + '-options';
  menu.className = 'picker-menu';
  menu.popover = 'auto';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', label);
  trigger.type = 'button';
  trigger.className = 'picker-trigger';
  trigger.setAttribute('popovertarget', menu.id);
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-controls', menu.id);
  trigger.setAttribute('aria-expanded', 'false');
  trigger.innerHTML = '<span></span>' + chevron;

  const options = [...select.options];
  const items = options.map(option => {
    const item = document.createElement('button');
    item.type = 'button';
    item.tabIndex = -1;
    item.className = 'picker-option';
    item.setAttribute('role', 'option');
    item.textContent = option.textContent;
    item.insertAdjacentHTML('beforeend', tick);
    item.addEventListener('click', () => {
      menu.hidePopover();
      trigger.focus({ preventScroll: true });
      if (select.value === option.value) return;
      select.value = option.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return item;
  });
  menu.append(...items);
  select.after(trigger, menu);
  select.hidden = true;

  const viewport = window.visualViewport;
  const padding = 12;
  const gap = 7;

  function position() {
    const anchor = trigger.getBoundingClientRect();
    const screenWidth = viewport?.width ?? window.innerWidth;
    const screenHeight = viewport?.height ?? window.innerHeight;
    const topEdge = (viewport?.offsetTop ?? 0) + padding;
    const leftEdge = (viewport?.offsetLeft ?? 0) + padding;
    const rightEdge = leftEdge + screenWidth - 2 * padding;
    const below = topEdge + screenHeight - 2 * padding - anchor.bottom - gap;
    const above = anchor.top - topEdge - gap;
    const desired = items.length * 40 + 12;
    const openBelow = below >= desired || below >= above;
    const height = Math.min(desired, Math.max(openBelow ? below : above, 48));
    const width = Math.min(Math.max(anchor.width, 212), rightEdge - leftEdge);
    menu.style.top = `${openBelow ? anchor.bottom + gap : Math.max(topEdge, anchor.top - height - gap)}px`;
    menu.style.left = `${Math.max(leftEdge, Math.min(anchor.left, rightEdge - width))}px`;
    menu.style.width = `${width}px`;
    menu.style.maxHeight = `${height}px`;
    menu.dataset.direction = openBelow ? 'down' : 'up';
  }

  function focusItem(index) {
    const item = items[index];
    item.focus({ preventScroll: true });
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop - 5;
    const bottom = item.offsetTop + item.offsetHeight + 5;
    if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight;
  }

  function sync() {
    const current = options[select.selectedIndex].textContent;
    trigger.firstElementChild.textContent = current;
    trigger.disabled = select.disabled;
    trigger.setAttribute('aria-label', `${label}: ${current}`);
    if (select.title) trigger.title = select.title;
    else trigger.removeAttribute('title');
    items.forEach((item, index) => {
      item.setAttribute('aria-selected', String(index === select.selectedIndex));
    });
  }

  const watch = [
    [window, 'resize'], [window, 'scroll'],
    ...(viewport ? [[viewport, 'resize'], [viewport, 'scroll']] : []),
  ];
  menu.addEventListener('beforetoggle', event => {
    const open = event.newState === 'open';
    trigger.setAttribute('aria-expanded', String(open));
    if (open) position();
    for (const [source, eventName] of watch) {
      if (open) source.addEventListener(eventName, position, { passive: true });
      else source.removeEventListener(eventName, position);
    }
  });
  menu.addEventListener('toggle', event => {
    if (event.newState === 'open') focusItem(select.selectedIndex);
  });

  trigger.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    menu.showPopover();
  });
  menu.addEventListener('keydown', event => {
    const index = items.indexOf(document.activeElement);
    const next = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index + items.length - 1) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      focusItem(next);
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      menu.hidePopover();
      trigger.focus({ preventScroll: true });
    }
  });
  select.addEventListener('change', sync);
  sync();
  return sync;
}
