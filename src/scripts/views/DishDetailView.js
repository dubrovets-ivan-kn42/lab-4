import { el, humanDate } from '../utils/domHelpers.js';

export class DishDetailView {
  renderInlineLoading(sheetNode) {
    if (!sheetNode) {
      return;
    }
    sheetNode.replaceChildren(
      el('div', {
        className: 'dish-card dish-card--skeleton',
        attrs: { 'aria-hidden': 'true' },
      }),
    );
  }

  renderInlineError(sheetNode, message) {
    if (!sheetNode) {
      return;
    }
    sheetNode.replaceChildren(
      el('div', {
        className: 'notice-box notice-box--alert',
        attrs: { role: 'alert' },
        children: [
          el('h2', { text: 'Recipe Unavailable' }),
          el('p', { text: message }),
          el('a', {
            className: 'pill-btn pill-btn--secondary',
            text: 'Back to Recipe List',
            attrs: { href: '#/list' },
          }),
        ],
      }),
    );
  }

  renderNotFound(sheetNode, badRoute) {
    if (!sheetNode) {
      return;
    }
    sheetNode.replaceChildren(
      el('div', {
        className: 'notice-box notice-box--alert',
        attrs: { role: 'alert' },
        children: [
          el('h2', { text: '404 — Unknown Kitchen Route' }),
          el('p', {
            text: `No screen matches "${badRoute}". Return to the recipe catalog to continue browsing.`,
          }),
          el('a', {
            className: 'pill-btn pill-btn--primary',
            text: 'Return to Catalog',
            attrs: { href: '#/list' },
          }),
        ],
      }),
    );
  }

  renderInlineSheet(sheetNode, dish) {
    if (!sheetNode) {
      return;
    }

    const cuisineName =
      dish.cuisine && typeof dish.cuisine === 'object'
        ? `${dish.cuisine.name} (${dish.cuisine.region})`
        : dish.cuisineLabel;

    const ingredientItems = (dish.ingredients || []).map((line) => el('li', { text: line }));
    const stepItems = (dish.steps || []).map((step) => el('li', { text: step }));
    const tipItems = (dish.tips || []).map((tip) =>
      el('li', { text: `${tip.chef}: ${tip.note}` }),
    );

    const tipsBlock = tipItems.length
      ? el('section', {
          className: 'steps-sheet__block',
          children: [
            el('h3', { className: 'steps-sheet__h2', text: 'Chef Pairing Notes' }),
            el('ul', { className: 'ingredients-box__list', children: tipItems }),
          ],
        })
      : null;

    const article = el('article', {
      className: 'recipe-article is-entering',
      children: [
        el('p', {
          className: 'crumb-trail',
          children: [
            el('a', {
              className: 'crumb-trail__back',
              text: '← Back to Filtered Results',
              attrs: { href: '#/list' },
            }),
          ],
        }),
        el('header', {
          className: 'recipe-article__head',
          children: [
            el('div', {
              className: 'recipe-article__tags',
              children: [
                el('span', { className: 'tag-pill', text: `${dish.prepMinutes} min total` }),
                el('span', {
                  className: 'tag-pill tag-pill--warm',
                  text: `${cuisineName} · ${dish.dietLabel}`,
                }),
              ],
            }),
            el('h2', { className: 'recipe-article__title', text: dish.title }),
            el('p', { className: 'recipe-article__summary', text: dish.summary }),
          ],
        }),
        el('dl', {
          className: 'prep-facts',
          children: [
            this.makeFactCell('Total Time', `${dish.prepMinutes} mins`),
            this.makeFactCell('Energy', `${dish.calories} kcal`),
            this.makeFactCell('Servings', `${dish.servings || 2} portions`),
            this.makeFactCell('Published', humanDate(dish.createdAt)),
          ],
        }),
        el('div', {
          className: 'culinary-split',
          children: [
            el('aside', {
              className: 'ingredients-box',
              children: [
                el('h3', { className: 'ingredients-box__title', text: 'Ingredients' }),
                el('ul', { className: 'ingredients-box__list', children: ingredientItems }),
                el('a', {
                  className: 'pill-btn pill-btn--primary ingredients-box__cta',
                  text: 'Open Full Recipe Page',
                  attrs: { href: `recipe.html?id=${dish.id}` },
                }),
              ],
            }),
            el('div', {
              className: 'steps-sheet',
              children: [
                el('section', {
                  className: 'steps-sheet__block',
                  children: [
                    el('h3', {
                      className: 'steps-sheet__h2',
                      text: 'Step-by-Step Preparation',
                    }),
                    el('ol', { className: 'steps-sheet__list', children: stepItems }),
                  ],
                }),
                tipsBlock,
              ],
            }),
          ],
        }),
      ],
    });

    sheetNode.replaceChildren(article);
  }

  makeFactCell(label, value) {
    return el('div', {
      className: 'prep-facts__cell',
      children: [
        el('dt', { className: 'prep-facts__label', text: label }),
        el('dd', { className: 'prep-facts__val', text: value }),
      ],
    });
  }

  hydrateStandalonePage(rootNode, dish) {
    if (!rootNode || !dish) {
      return;
    }

    const setText = (selector, value) => {
      const target = rootNode.querySelector(selector);
      if (target) {
        target.textContent = value;
      }
    };

    document.title = `${dish.title} | ForkCraft`;
    setText('[data-r-time]', `${dish.prepMinutes} min total`);
    setText('[data-r-diet]', `${dish.cuisineLabel} · ${dish.dietLabel}`);
    setText('[data-r-title]', dish.title);
    setText('[data-r-summary]', dish.summary);
    setText('[data-r-minutes]', `${dish.prepMinutes} mins`);
    setText('[data-r-kcal]', `${dish.calories} kcal`);
    setText('[data-r-servings]', `${dish.servings || 2} portions`);

    const dateNode = rootNode.querySelector('[data-r-date]');
    if (dateNode) {
      dateNode.setAttribute('datetime', dish.createdAt);
      dateNode.textContent = humanDate(dish.createdAt);
    }

    const ingList = rootNode.querySelector('[data-r-ingredients]');
    if (ingList && Array.isArray(dish.ingredients)) {
      ingList.replaceChildren(...dish.ingredients.map((item) => el('li', { text: item })));
    }

    const stepsList = rootNode.querySelector('[data-r-steps]');
    if (stepsList && Array.isArray(dish.steps)) {
      stepsList.replaceChildren(...dish.steps.map((step) => el('li', { text: step })));
    }

    const macros = dish.macros || {};
    setText('[data-r-table-kcal]', `${dish.calories} kcal`);
    setText('[data-r-protein]', `${macros.protein || 32} g`);
    setText('[data-r-carbs]', `${macros.carbs || 38} g`);
    setText('[data-r-fats]', `${macros.fats || 16} g`);
  }
}
