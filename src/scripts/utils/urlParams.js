const DEFAULTS = {
  q: '',
  cuisine: '',
  diet: '',
  sort: 'stars:desc',
  page: 1,
};

export function parseCatalogQuery() {
  const params = new URLSearchParams(window.location.search);
  const parsedPage = Number.parseInt(params.get('page') || '1', 10);

  return {
    q: params.get('q') || DEFAULTS.q,
    cuisine: params.get('cuisine') || DEFAULTS.cuisine,
    diet: params.get('diet') || DEFAULTS.diet,
    sort: params.get('sort') || DEFAULTS.sort,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };
}

export function pushCatalogQuery(state, replace = false) {
  const params = new URLSearchParams();

  if (state.q && state.q.trim()) {
    params.set('q', state.q.trim());
  }
  if (state.cuisine) {
    params.set('cuisine', state.cuisine);
  }
  if (state.diet) {
    params.set('diet', state.diet);
  }
  if (state.sort && state.sort !== DEFAULTS.sort) {
    params.set('sort', state.sort);
  }
  if (state.page && state.page > 1) {
    params.set('page', String(state.page));
  }

  const query = params.toString();
  const hash = window.location.hash || '';
  const targetUrl = `${window.location.pathname}${query ? `?${query}` : ''}${hash}`;

  if (replace) {
    window.history.replaceState(state, '', targetUrl);
  } else {
    window.history.pushState(state, '', targetUrl);
  }
}

export function defaultCatalogState() {
  return { ...DEFAULTS };
}
