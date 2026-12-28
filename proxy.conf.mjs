// The browser only ever talks to the dev server, so the backend needs no CORS setup.
export default {
  '/api': {
    target: process.env.PRICER_API_URL ?? 'http://localhost:8081',
  },
};
