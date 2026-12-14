export class RecipeRepository {
  constructor(gateway, cache) {
    this.gateway = gateway;
    this.cache = cache;
  }

  async listDishes(criteria = {}, signal) {
    const {
      page = 1,
      limit = 6,
      q = '',
      cuisine = '',
      diet = '',
      sort = 'stars:desc',
    } = criteria;

    const [sortField = 'stars', sortOrder = 'desc'] = sort.split(':');
    const queryParams = {
      _page: page,
      _limit: limit,
      _sort: sortField,
      _order: sortOrder,
    };

    if (q.trim()) {
      queryParams.q = q.trim();
    }
    if (cuisine) {
      queryParams.cuisineSlug = cuisine;
    }
    if (diet) {
      queryParams.diet = diet;
    }

    const cacheKey = `list:${JSON.stringify(queryParams)}`;
    const cached = this.cache.read(cacheKey);
    if (cached) {
      return cached;
    }

    const response = await this.gateway.get('/recipes', queryParams, signal);
    const totalHeader = response.headers['x-total-count'];
    const totalCount = totalHeader ? Number(totalHeader) : response.data.length;
    const result = {
      items: response.data,
      totalCount,
    };

    this.cache.write(cacheKey, result);
    return result;
  }

  async getDishById(id, signal) {
    const cacheKey = `dish:${id}`;
    const cached = this.cache.read(cacheKey);
    if (cached) {
      return cached;
    }

    const response = await this.gateway.get(
      `/recipes/${encodeURIComponent(id)}`,
      { _expand: 'cuisine', _embed: 'tips' },
      signal,
    );
    this.cache.write(cacheKey, response.data);
    return response.data;
  }

  async patchStars(id, nextStars) {
    const response = await this.gateway.patch(`/recipes/${encodeURIComponent(id)}`, {
      stars: nextStars,
    });
    this.cache.purgeAll();
    return response.data;
  }

  async createSubmission(formPayload) {
    const response = await this.gateway.post('/submissions', {
      ...formPayload,
      createdAt: new Date().toISOString(),
    });
    this.cache.purgeAll();
    return response.data;
  }
}
