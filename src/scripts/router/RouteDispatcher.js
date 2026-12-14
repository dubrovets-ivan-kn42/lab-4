export class RouteDispatcher {
  constructor({ onListRoute, onItemRoute, onUnknownRoute }) {
    this.onListRoute = onListRoute;
    this.onItemRoute = onItemRoute;
    this.onUnknownRoute = onUnknownRoute;
    this.boundDispatch = () => this.dispatchCurrent();
  }

  start() {
    window.addEventListener('hashchange', this.boundDispatch);
    this.dispatchCurrent();
  }

  dispatchCurrent() {
    const rawHash = window.location.hash || '';
    if (!rawHash || rawHash === '#' || rawHash === '#/list') {
      this.onListRoute();
      return;
    }

    const itemMatch = /^#\/item\/([a-zA-Z0-9-]+)$/.exec(rawHash);
    if (itemMatch) {
      this.onItemRoute(itemMatch[1]);
      return;
    }

    this.onUnknownRoute(rawHash);
  }
}
