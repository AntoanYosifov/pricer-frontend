# Pricer frontend

[![CI](https://github.com/AntoanYosifov/pricer-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/AntoanYosifov/pricer-frontend/actions/workflows/ci.yml)

**Is now a good time to buy this, and where?**

The Angular frontend for [Pricer](https://github.com/AntoanYosifov/pricer-backend), which records the price of everyday groceries in Austrian supermarkets every day.

**Status:** early. The front page starts with the prices that are unusually good right now, then lists every product by group, with its latest price per store and a badge that compares the price with its own history. Each product has a page with its price history per store, as a chart and as a table, and below it how prices of that kind of food moved in Austria. The header leads to each group and has a search by name or category.

## Run it locally

You need Node 26 (see [`.nvmrc`](.nvmrc)) and the backend running with its `dev` profile, which serves invented prices on port 8081. Its README explains how.

```bash
npm ci
npm start
```

Open <http://localhost:4200>. The dev server passes every `/api` request on to the backend. To use another address:

```bash
PRICER_API_URL=http://localhost:8080 npm start
```

## Checks

| Command                | What it does                               |
| ---------------------- | ------------------------------------------ |
| `npm test`             | Unit and component tests with Vitest       |
| `npm run lint`         | Type-aware lint rules, see below           |
| `npm run format:check` | One code format; `npm run format` fixes it |
| `npm run build`        | Production build with strict templates     |

CI runs all four on every pull request, plus a secret scan. To scan every commit locally too, install [gitleaks](https://github.com/gitleaks/gitleaks) and run:

```bash
git config core.hooksPath .githooks
```

## Rules the code enforces

Each rule fails the lint step.

- **Features stay apart.** A folder in `src/app/` doesn't import from another one. Code that two features need goes to `src/app/shared/`, and the files directly in `src/app/` combine features.
- **Only `*-api.ts` files talk to the backend.**
- **No manual `subscribe()` and no timers.** Both are easy to leak. Data is loaded with `httpResource()`.
- **No `any`**, also not in templates, and every `switch` over a fixed set of values covers all of them.

One more rule is checked on the pull request itself: its description names the latest commit that someone other than the author has reviewed.

## Data and legal

This is a non-commercial project. It is not affiliated with any retailer, and the prices it shows may be incomplete or wrong. Collected price data is not published here.

## License

The code is available under the [MIT License](LICENSE).
