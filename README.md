# Global Bank

A polished, responsive web banking demo built with HTML, CSS, and vanilla JavaScript.

## Demo login

- Username: `demo`
- Password: `bank123`

## Features

- Validated sign-in with persistent or session-only authentication
- Responsive account dashboard with balance, monthly cash flow, and spending insight
- Philippine peso account balances and transaction amounts
- Two-step money transfer flow with validation, review, and confirmation
- Persistent balances and transactions using browser `localStorage`
- Searchable and filterable transaction history
- CSV transaction export
- Persistent light and dark themes with system preference detection
- Mobile navigation, accessible form feedback, and status notifications
- Automatic migration of data saved by the original prototype

## Run locally

Start any static web server from the project directory. For example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Important

This is a frontend demonstration. Authentication and account data live in the browser and are not secure enough for real banking. A production application requires a protected backend, a database, encrypted network transport, server-side sessions, identity verification, audit logging, fraud controls, and integration with regulated payment services.
