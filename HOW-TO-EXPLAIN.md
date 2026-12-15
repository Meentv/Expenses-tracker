# How to explain PocketLedger

## A short project explanation

“PocketLedger is a personal finance tracker made with HTML, CSS, and JavaScript. HTML gives the page its structure. CSS controls its layout and colors. JavaScript reads income and expense records, checks form entries, calculates totals, and updates the page. The browser saves records locally so they remain after a refresh.”

## What each file is for

- index.html: the page structure and form fields.
- css/style.css: the color variables, layout, buttons, charts, and responsive rules.
- js/main.js: the user actions, such as adding a record, filtering a table, and refreshing the dashboard.
- js/data.js: allowed categories and checks that reject invalid transaction data.
- js/calculations.js: small functions for totals, balances, monthly spending, and categories.
- js/storage.js: reading, saving, and checking JSON backups in local storage.
- js/api.js: the exchange-rate request and saved-rate fallback. NGN pairs use ExchangeRate-API; other pairs use Frankfurter.
- package.json: the start command runs the local server with Node.js.
- server.js: serves the app on this computer so browser modules load correctly.
- tests/finance.test.js: examples proving that the money and total calculations work.

## Follow one transaction

1. The user fills the form in index.html.
2. The submit handler in js/main.js changes the naira amount to kobo and calls validateTransaction.
3. A valid record is added to the records array.
4. saveTransactions writes the array to local storage.
5. renderPage recalculates the balance and asks the render functions to update the chart and tables.

## Why store kobo?

JavaScript decimal numbers can have small rounding errors. Storing whole kobo makes additions exact. The app divides by 100 only when it displays a naira amount.

## Why is there a local server?

Browsers restrict JavaScript modules when a page is opened directly from a file. `npm start` runs server.js, which uses Node.js to serve the files from http://localhost:8000.

## How to change the design

Open css/style.css. The first section holds the main colors. The later @media sections change the sidebar, grid, and filters for narrower screens. The PocketLedger logo is a small SVG in index.html: its book outline and ruled lines point to the ledger idea without an image package.
