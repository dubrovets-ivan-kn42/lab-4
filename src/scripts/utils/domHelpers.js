import dayjs from 'dayjs';

export function el(tagName, options = {}) {
  const node = document.createElement(tagName);

  if (options.className) {
    node.className = options.className;
  }
  if (options.text !== undefined && options.text !== null) {
    node.textContent = String(options.text);
  }
  if (options.attrs) {
    Object.entries(options.attrs).forEach(([attr, val]) => {
      if (val !== undefined && val !== null && val !== false) {
        node.setAttribute(attr, String(val));
      }
    });
  }
  if (Array.isArray(options.children)) {
    options.children.forEach((child) => {
      if (child) {
        node.appendChild(child);
      }
    });
  }

  return node;
}

export function humanDate(isoDate) {
  const parsed = dayjs(isoDate);
  return parsed.isValid() ? parsed.format('MMM D, YYYY') : String(isoDate || '');
}

export function debounceCall(callback, waitMs = 320) {
  let timerId = null;
  return (...args) => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => {
      callback(...args);
    }, waitMs);
  };
}
