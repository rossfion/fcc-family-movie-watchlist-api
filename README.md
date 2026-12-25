# Family Movie Watchlist API

A RESTful API built with Node.js and Express (ESM) that manages household movie watchlists with JWT-based authentication and role-based access control (RBAC). Built as part of the freeCodeCamp Backend Development curriculum. This is an optional project (as at December 2026).

## Features

- **JWT Authentication:** Stateless login endpoint issuing signed JSON Web Tokens (`HS256`).
- **Role-Based Authorization:**
  - Any authenticated family member (`parent` or `child`) can view any user's watchlist.
  - `parent` accounts can add, update, and delete movies on any family member's watchlist.
  - Non-parent accounts can only modify their own watchlist (`403 Forbidden` otherwise).
- **Security Hardening:** Configured with `helmet` HTTP security headers and `bcryptjs` password verification.
- **Persistent JSON Storage:** Reads and writes user and watchlist state directly to local JSON data stores.

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express
- **Authentication & Security:** `jsonwebtoken`, `bcryptjs`, `helmet`

## Project Structure

```text
├── data/
│   ├── users.json          # User accounts, hashed passwords, and roles
│   └── watchlists.json     # Movie watchlists keyed by user ID
├── middleware/
│   └── authenticate.js     # Bearer token verification middleware
├── utils/
│   └── jwt.js              # JWT signing and verification helpers
├── index.js                # Express app entry point and route definitions
└── package.json
