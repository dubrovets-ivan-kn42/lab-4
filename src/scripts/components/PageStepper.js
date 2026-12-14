import { el } from '../utils/domHelpers.js';

export class PageStepper {
  constructor(mountNode, onSelectPage) {
    this.mountNode = mountNode;
    this.onSelectPage = onSelectPage;
  }

  render({ currentPage, totalCount, pageSize }) {
    if (!this.mountNode) {
      return;
    }

    this.mountNode.replaceChildren();
    const totalPages = Math.ceil(totalCount / pageSize);
    if (totalPages <= 1) {
      return;
    }

    const prevBtn = el('button', {
      className: 'stepper__btn',
      text: 'Prev',
      attrs: {
        type: 'button',
        'aria-label': 'Previous page',
      },
    });
    prevBtn.disabled = currentPage <= 1;
    prevBtn.addEventListener('click', () => {
      if (currentPage > 1) {
        this.onSelectPage(currentPage - 1);
      }
    });
    this.mountNode.appendChild(prevBtn);

    for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
      const pageBtn = el('button', {
        className: 'stepper__btn',
        text: String(pageNum),
        attrs: {
          type: 'button',
          'aria-label': `Page ${pageNum}`,
          'aria-current': pageNum === currentPage ? 'page' : false,
        },
      });
      pageBtn.addEventListener('click', () => {
        if (pageNum !== currentPage) {
          this.onSelectPage(pageNum);
        }
      });
      this.mountNode.appendChild(pageBtn);
    }

    const nextBtn = el('button', {
      className: 'stepper__btn',
      text: 'Next',
      attrs: {
        type: 'button',
        'aria-label': 'Next page',
      },
    });
    nextBtn.disabled = currentPage >= totalPages;
    nextBtn.addEventListener('click', () => {
      if (currentPage < totalPages) {
        this.onSelectPage(currentPage + 1);
      }
    });
    this.mountNode.appendChild(nextBtn);
  }
}
