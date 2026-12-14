import '../scss/main.scss';
import { ApiGateway } from './api/ApiGateway.js';
import { StorageCache } from './api/StorageCache.js';
import { RecipeRepository } from './services/RecipeRepository.js';
import {
  defaultCatalogState,
  parseCatalogQuery,
  pushCatalogQuery,
} from './utils/urlParams.js';
import { debounceCall } from './utils/domHelpers.js';
import { PageStepper } from './components/PageStepper.js';
import { RouteDispatcher } from './router/RouteDispatcher.js';
import { CatalogBoardView } from './views/CatalogBoardView.js';
import { DishDetailView } from './views/DishDetailView.js';
import { RecipeFormController } from './views/RecipeFormController.js';

const STARRED_STORAGE_KEY = 'forkcraft:starred-ids';
const PAGE_LIMIT = 6;

function loadStarredSet() {
  try {
    const raw = window.localStorage.getItem(STARRED_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveStarredSet(starredSet) {
  try {
    window.localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(Array.from(starredSet)));
  } catch {
    // Ignore storage quota issues
  }
}

function setupOptimisticStars(repository, starredSet) {
  document.addEventListener('click', async (event) => {
    const starBtn = event.target.closest('[data-action="star"]');
    if (!starBtn || starBtn.disabled) {
      return;
    }

    const card = starBtn.closest('[data-dish-id]');
    if (!card) {
      return;
    }

    const dishId = card.getAttribute('data-dish-id');
    const prevStars = Number(starBtn.getAttribute('data-stars') || '0');
    const wasStarred = starredSet.has(dishId);
    const nextStars = wasStarred ? Math.max(0, prevStars - 1) : prevStars + 1;

    starBtn.disabled = true;
    starBtn.setAttribute('data-stars', String(nextStars));
    starBtn.setAttribute('aria-pressed', wasStarred ? 'false' : 'true');
    starBtn.textContent = `★ ${nextStars}`;

    if (wasStarred) {
      starredSet.delete(dishId);
    } else {
      starredSet.add(dishId);
    }
    saveStarredSet(starredSet);

    try {
      await repository.patchStars(dishId, nextStars);
    } catch {
      starBtn.setAttribute('data-stars', String(prevStars));
      starBtn.setAttribute('aria-pressed', wasStarred ? 'true' : 'false');
      starBtn.textContent = `★ ${prevStars}`;
      if (wasStarred) {
        starredSet.add(dishId);
      } else {
        starredSet.delete(dishId);
      }
      saveStarredSet(starredSet);
    } finally {
      starBtn.disabled = false;
    }
  });
}

async function initHomeShowcase(repository, starredSet) {
  const homeGrid = document.querySelector('[data-home-dishes]');
  if (!homeGrid) {
    return;
  }

  const view = new CatalogBoardView(homeGrid, null);
  try {
    const { items } = await repository.listDishes({
      page: 1,
      limit: 3,
      sort: 'stars:desc',
    });
    if (items.length) {
      view.renderDishes(items, {
        useSpaLinks: false,
        starredIds: starredSet,
      });
    }
  } catch {
    // Preserve static SSR fallback cards when offline
  }
}

function initCatalogWorkspace(repository, detailView, starredSet) {
  const filterForm = document.querySelector('[data-recipe-filters]');
  const boardSection = document.querySelector('[data-board-section]');
  const boardGrid = document.querySelector('[data-board-grid]');
  const statusNode = document.querySelector('[data-board-status]');
  const stepperNode = document.querySelector('[data-stepper]');
  const spaSheet = document.querySelector('[data-spa-sheet]');

  if (!filterForm || !boardSection || !boardGrid) {
    return;
  }

  const boardView = new CatalogBoardView(boardGrid, statusNode);
  let state = parseCatalogQuery();
  let listController = null;
  let detailController = null;

  const syncFormInputs = () => {
    filterForm.elements.q.value = state.q;
    filterForm.elements.cuisine.value = state.cuisine;
    filterForm.elements.diet.value = state.diet;
    filterForm.elements.sort.value = state.sort;
  };

  const stepper = new PageStepper(stepperNode, (targetPage) => {
    state = { ...state, page: targetPage };
    pushCatalogQuery(state);
    loadCatalogPage();
    boardSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  async function loadCatalogPage() {
    if (listController) {
      listController.abort();
    }
    listController = new AbortController();
    boardView.renderSkeletons(PAGE_LIMIT);

    try {
      const { items, totalCount } = await repository.listDishes(
        { ...state, limit: PAGE_LIMIT },
        listController.signal,
      );

      if (!items.length) {
        boardView.renderEmptyState(() => {
          state = defaultCatalogState();
          syncFormInputs();
          pushCatalogQuery(state);
          loadCatalogPage();
        });
        stepper.render({ currentPage: 1, totalCount: 0, pageSize: PAGE_LIMIT });
        return;
      }

      boardView.renderDishes(items, {
        totalCount,
        useSpaLinks: true,
        starredIds: starredSet,
      });
      stepper.render({
        currentPage: state.page,
        totalCount,
        pageSize: PAGE_LIMIT,
      });
    } catch (err) {
      if (err.isCanceled) {
        return;
      }
      boardView.renderErrorState(err.message, () => loadCatalogPage());
      stepper.render({ currentPage: 1, totalCount: 0, pageSize: PAGE_LIMIT });
    }
  }

  const applyFilterChange = (replaceHistory = false) => {
    state = {
      q: filterForm.elements.q.value,
      cuisine: filterForm.elements.cuisine.value,
      diet: filterForm.elements.diet.value,
      sort: filterForm.elements.sort.value,
      page: 1,
    };
    if (window.location.hash && window.location.hash !== '#/list') {
      window.location.hash = '#/list';
    }
    pushCatalogQuery(state, replaceHistory);
    loadCatalogPage();
  };

  const debouncedSearch = debounceCall(() => applyFilterChange(true), 320);

  syncFormInputs();
  filterForm.elements.q.addEventListener('input', debouncedSearch);
  ['cuisine', 'diet', 'sort'].forEach((fieldName) => {
    filterForm.elements[fieldName].addEventListener('change', () => applyFilterChange(false));
  });

  filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    applyFilterChange(false);
  });

  filterForm.addEventListener('reset', () => {
    window.setTimeout(() => {
      state = defaultCatalogState();
      syncFormInputs();
      pushCatalogQuery(state);
      loadCatalogPage();
    }, 0);
  });

  window.addEventListener('popstate', () => {
    state = parseCatalogQuery();
    syncFormInputs();
    if (!window.location.hash || window.location.hash === '#/list') {
      loadCatalogPage();
    }
  });

  const router = new RouteDispatcher({
    onListRoute: () => {
      spaSheet.classList.add('is-concealed');
      boardSection.classList.remove('is-concealed');
      loadCatalogPage();
    },
    onItemRoute: async (dishId) => {
      if (detailController) {
        detailController.abort();
      }
      detailController = new AbortController();
      boardSection.classList.add('is-concealed');
      spaSheet.classList.remove('is-concealed');
      detailView.renderInlineLoading(spaSheet);

      try {
        const dish = await repository.getDishById(dishId, detailController.signal);
        detailView.renderInlineSheet(spaSheet, dish);
      } catch (err) {
        if (!err.isCanceled) {
          detailView.renderInlineError(spaSheet, err.message);
        }
      }
    },
    onUnknownRoute: (badHash) => {
      boardSection.classList.add('is-concealed');
      spaSheet.classList.remove('is-concealed');
      detailView.renderNotFound(spaSheet, badHash);
    },
  });

  router.start();
}

async function initStandaloneRecipe(repository, detailView) {
  const standaloneRoot = document.querySelector('[data-standalone-recipe]');
  if (!standaloneRoot) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const dishId = params.get('id') || '1';

  try {
    const dish = await repository.getDishById(dishId);
    detailView.hydrateStandalonePage(standaloneRoot, dish);
  } catch {
    // Keep semantic HTML fallback content if API is offline
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const gateway = new ApiGateway('http://localhost:3001');
  const cache = new StorageCache('forkcraft:api:', 60000);
  const repository = new RecipeRepository(gateway, cache);
  const detailView = new DishDetailView();
  const starredSet = loadStarredSet();

  setupOptimisticStars(repository, starredSet);
  initHomeShowcase(repository, starredSet);
  initCatalogWorkspace(repository, detailView, starredSet);
  initStandaloneRecipe(repository, detailView);

  const formNode = document.querySelector('[data-chef-form]');
  if (formNode) {
    const formController = new RecipeFormController(formNode, repository);
    formController.mount();
  }
});
