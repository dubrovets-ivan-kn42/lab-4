import axios from 'axios';

export class ApiGateway {
  constructor(baseURL = 'http://localhost:3001') {
    this.http = axios.create({
      baseURL,
      timeout: 8000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.http.interceptors.response.use(
      (res) => res,
      (err) => {
        if (axios.isCancel(err) || err.code === 'ERR_CANCELED') {
          const canceled = new Error('Request superseded by newer input');
          canceled.isCanceled = true;
          return Promise.reject(canceled);
        }

        const status = err.response ? err.response.status : 0;
        const detail =
          status === 404
            ? 'Requested recipe was not found on the server.'
            : 'Kitchen API is unreachable. Ensure json-server is running on port 3001.';

        const normalized = new Error(detail);
        normalized.status = status;
        normalized.isCanceled = false;
        return Promise.reject(normalized);
      },
    );
  }

  get(url, params = {}, signal) {
    return this.http.get(url, { params, signal });
  }

  post(url, payload) {
    return this.http.post(url, payload);
  }

  patch(url, payload) {
    return this.http.patch(url, payload);
  }
}
