# PocketLedger

PocketLedger is a personal finance tracker for recording income, managing monthly budgets, and reviewing spending. The interface is designed around everyday use on desktop and mobile, with Nigerian naira as its primary currency.

## Run the app

Install Node.js, open this folder in VS Code, and run:

```sh
npm start
```

Open [http://localhost:8000](http://localhost:8000). To use another port, set the `PORT` environment variable before starting the server.

## What it does

- Records and edits income and expense transactions.
- Filters activity by date, type, category, and search term.
- Tracks monthly spending against a budget.
- Shows six months of cash flow and expense breakdowns.
- Exports CSV files and creates or restores JSON backups.
- Saves data in the current browser, with a light and dark appearance.
- Shows indicative exchange rates using Frankfurter and ExchangeRate-API.

## Project layout

- `index.html` contains the page content and forms.
- `css/style.css` contains the colors, layout, and responsive styles.
- `js/main.js` connects the interface to the finance functions.
- `js/data.js` validates transaction data and defines categories.
- `js/calculations.js` calculates totals, budgets, and category spending.
- `js/storage.js` reads and writes browser data and backups.
- `js/api.js` requests indicative exchange rates.
- `server.js` serves the app locally using Node.js.
- `HOW-TO-EXPLAIN.md` gives a plain-language guide to the code.

## Data and scope

Transactions and budgets stay in this browser's local storage. They are not encrypted, backed up automatically, synced between devices, or connected to bank accounts. Create a JSON backup before clearing browser data or changing computers.

Exchange rates are indicative and require an internet connection. The tracker itself works without network access after its files are available locally.
