# Dual Portal React

## Security rules (always follow)
- NEVER read, open, search, print or copy `.env` or `.env.*` files, by any tool or shell command.
- NEVER read, log or display real token values or browser localStorage contents.
- Writing app code that stores and sends tokens is allowed. Use placeholders, never real values.
- If a task seems to need a secret, stop and ask me.

## Architecture rules
- `src/admin/*` and `src/client/*` must never import from each other. No `shared/` folder.
- Token keys: `admin_token` + `admin_role` for admin, `client_token` for client.
- Redirect `/staff` to `/dashboard` unless `admin_role === 'SUPER_ADMIN'`.
- Force logout from `/dashboard` when `clientApi` gets a `403` locked-account response.
- User fields: `name`, `city`, `email`, `mobile`, `amount`, `locked`.
- An amount added by an admin is summed with the existing balance.

## Stack
- React 19, React Router 7, Axios, lucide-react, socket.io-client
- Vite 6 with `@vitejs/plugin-react`, Tailwind CSS 4 with `@tailwindcss/vite`
- Scripts: `npm run dev`, `npm run build`

## Folder structure
```text
src/
├── admin/
│   ├── adminApi.js         Axios client (VITE_ADMIN_API_URL); admin_token + admin_role
│   ├── adminValidation.js  checks run before every admin POST/PUT
│   ├── AdminContext.jsx    signed-in admin, loaded users/staff, actions
│   ├── AdminForms.jsx      modal, person form, add-amount form
│   ├── AdminLayout.jsx     sidebar shell and toast
│   ├── AdminApp.jsx        admin routes (inside AdminProvider)
│   ├── AdminLogin.jsx      /
│   ├── AdminDashboard.jsx  /dashboard (Users, My profile)
│   ├── ManageAdmins.jsx    /staff (SUPER_ADMIN only)
│   ├── index.html, main.jsx  admin entry (port 5174)
├── client/
│   ├── clientApi.js        Axios client (VITE_CLIENT_API_URL); client_token; 403 force logout
│   ├── clientSocket.js     Socket.IO client (VITE_SOCKET_URL); auth = client token
│   ├── clientValidation.js checks run before POST /login
│   ├── ClientLogin.jsx     /
│   ├── ClientDashboard.jsx /dashboard
│   └── Logo.jsx
├── client/
│   ├── ClientApp.jsx       client routes
│   ├── index.html, main.jsx  client entry (port 5173)
└── index.css               Tailwind + theme (.theme-admin = admin indigo)
```

## API & realtime
- Every POST/PUT body is validated in the app before it is sent. The backend validates again.
- Admin REST calls go only through `adminApi.js`; client calls only through `clientApi.js`.
- Client socket: connect with `auth: { token: client_token }`.
  - `balance_updated` `{ amount }` -> update the balance and show the credit.
  - `account_locked` -> disconnect, clear `client_token`, return to `/` with the notice.
- No sample data in the app. All data comes from the API.

## Routes (`src/client/ClientApp.jsx`, `src/admin/AdminApp.jsx`)
- Client (emerald theme): `/`, `/dashboard`
- Admin (indigo/dark theme, port 5174): `/`, `/dashboard`, `/staff`
- Anything else redirects to `/`
- `/dashboard` with no stored token redirects to `/` on each app's sign-in page.