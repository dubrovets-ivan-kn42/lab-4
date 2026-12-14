import { el, humanDate } from '../utils/domHelpers.js';

export class CatalogBoardView {
  constructor(gridNode, statusNode) {
    this.gridNode = gridNode;
    this.statusNode = statusNode;
  }

  setStatusText(message) {
    if (this.statusNode) {
      this.statusNode.textContent = message;
    }
  }

  renderSkeletons(count = 6) {
    if (!this.gridNode) {
      return;
    }
    this.setStatusText('Loading nutrition-balanced dishes...');
    const placeholders = [];
    for (let i = 0; i < count; i += 1) {
      placeholders.push(
        el('li', {
          className: 'dish-grid__col',
          children: [
            el('div', {
              className: 'dish-card dish-card--skeleton',
              attrs: { 'aria-hidden': 'true' },
            }),
          ],
        }),
      );
    }
    this.gridNode.replaceChildren(...placeholders);
  }

  renderErrorState(errorMessage, onRetry) {
    if (!this.gridNode) {
      return;
    }
    this.setStatusText('Unable to load recipes');

    const retryBtn = el('button', {
      className: 'pill-btn pill-btn--primary',
      text: 'Retry Connection',
      attrs: { type: 'button' },
    });
    retryBtn.addEventListener('click', onRetry);

    const alertBox = el('li', {
      className: 'dish-grid__col dish-grid__col--wide',
      children: [
        el('div', {
          className: 'notice-box notice-box--alert',
          attrs: { role: 'alert' },
          children: [
            el('h3', { text: 'Kitchen API Connection Issue' }),
            el('p', { text: errorMessage }),
            retryBtn,
          ],
        }),
      ],
    });

    this.gridNode.replaceChildren(alertBox);
  }

  renderEmptyState(onResetFilters) {
    if (!this.gridNode) {
      return;
    }
    this.setStatusText('0 matching recipes');

    const clearBtn = el('button', {
      className: 'pill-btn pill-btn--secondary',
      text: 'Reset All Filters',
      attrs: { type: 'button' },
    });
    clearBtn.addEventListener('click', onResetFilters);

    const emptyItem = el('li', {
      className: 'dish-grid__col dish-grid__col--wide',
      children: [
        el('div', {
          className: 'notice-box',
          children: [
            el('h3', { text: 'No Pantry Matches Found' }),
            el('p', {
              text: 'Try another ingredient keyword or broaden your cuisine and dietary filters.',
            }),
            clearBtn,
          ],
        }),
      ],
    });

    this.gridNode.replaceChildren(emptyItem);
  }

  renderDishes(dishes, { totalCount, useSpaLinks = true, starredIds = new Set() } = {}) {
    if (!this.gridNode) {
      return;
    }

    if (!dishes.length) {
      return;
    }

    if (typeof totalCount === 'number') {
      this.setStatusText(`Showing ${dishes.length} of ${totalCount} recipes`);
    }

    const nodes = dishes.map((dish) =>
      this.buildDishCardNode(dish, {
        href: useSpaLinks ? `#/item/${dish.id}` : `recipe.html?id=${dish.id}`,
        isStarred: starredIds.has(String(dish.id)),
      }),
    );

    this.gridNode.replaceChildren(...nodes);
  }

  buildDishCardNode(dish, { href, isStarred }) {
    const basePhoto = dish.photo || 'media/dish-mediterranean';
    const sizesAttr = '(min-width: 1280px) 380px, (min-width: 768px) 45vw, 100vw';

    const picture = el('picture', {
      children: [
        el('source', {
          attrs: {
            type: 'image/webp',
            srcset: `${basePhoto}-640.webp 640w, ${basePhoto}-1280.webp 1280w, ${basePhoto}-1920.webp 1920w`,
            sizes: sizesAttr,
          },
        }),
        el('img', {
          className: 'dish-card__img',
          attrs: {
            src: `${basePhoto}-640.jpg`,
            srcset: `${basePhoto}-640.jpg 640w, ${basePhoto}-1280.jpg 1280w, ${basePhoto}-1920.jpg 1920w`,
            sizes: sizesAttr,
            width: '640',
            height: '360',
            alt: '',
            loading: 'lazy',
          },
        }),
      ],
    });

    const mediaWrap = el('div', {
      className: 'dish-card__media',
      children: [
        picture,
        el('span', {
          className: 'tag-pill dish-card__float',
          text: `${dish.prepMinutes} min · ${dish.calories} kcal`,
        }),
      ],
    });

    const starBtn = el('button', {
      className: 'dish-card__star',
      text: `★ ${dish.stars}`,
      attrs: {
        type: 'button',
        'data-action': 'star',
        'data-stars': String(dish.stars),
        'aria-pressed': isStarred ? 'true' : 'false',
        'aria-label': `Mark ${dish.title} as helpful`,
      },
    });

    const stamp = el('p', {
      className: 'dish-card__stamp',
      text: 'Published ',
      children: [
        el('time', {
          text: humanDate(dish.createdAt),
          attrs: { datetime: dish.createdAt },
        }),
      ],
    });

    const body = el('div', {
      className: 'dish-card__body',
      children: [
        el('p', {
          className: 'dish-card__eyebrow',
          text: `${dish.cuisineLabel} · ${dish.dietLabel}`,
        }),
        el('h3', {
          className: 'dish-card__title',
          children: [
            el('a', {
              className: 'dish-card__link',
              text: dish.title,
              attrs: { href },
            }),
          ],
        }),
        el('p', {
          className: 'dish-card__desc',
          text: dish.summary,
        }),
        stamp,
        el('div', {
          className: 'dish-card__bar',
          children: [
            starBtn,
            el('a', {
              className: 'pill-btn pill-btn--secondary',
              text: 'Open Recipe',
              attrs: { href },
            }),
          ],
        }),
      ],
    });

    return el('li', {
      className: 'dish-grid__col',
      children: [
        el('article', {
          className: 'dish-card is-entering',
          attrs: { 'data-dish-id': String(dish.id) },
          children: [mediaWrap, body],
        }),
      ],
    });
  }
}
