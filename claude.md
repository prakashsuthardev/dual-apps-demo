# Dual Portal React

## Security rules (always follow)
- NEVER read, open, search, print or copy `.env` or `.env.*` files, by any tool or shell command.
- NEVER read, log or display real token values or browser localStorage contents.
- Writing app code that stores and sends tokens is allowed. Use placeholders, never real values.
- If a task seems to need a secret, stop and ask me.

## Architecture rules
- `src/admin/*` and `src/client/*` must never import from each other. No `shared/` folder.
- Token keys: `admin_token` + `admin_role` for admin, `client_token` for client.
- Redirect `/admin/staff` to `/admin/dashboard` unless `admin_role === 'SUPER_ADMIN'`.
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
│   ├── AdminLogin.jsx      /admin
│   ├── AdminDashboard.jsx  /admin/dashboard (Users, My profile)
│   └── ManageAdmins.jsx    /admin/staff (SUPER_ADMIN only)
├── client/
│   ├── clientApi.js        Axios client (VITE_CLIENT_API_URL); client_token; 403 force logout
│   ├── clientSocket.js     Socket.IO client (VITE_SOCKET_URL); auth = client token
│   ├── clientValidation.js checks run before POST /login
│   ├── ClientLogin.jsx     /
│   ├── ClientDashboard.jsx /dashboard
│   └── Logo.jsx
├── App.jsx                 top-level routes
├── main.jsx                React root
└── index.css               Tailwind + theme (.theme-admin = admin indigo)
```

## API & realtime
- Every POST/PUT body is validated in the app before it is sent. The backend validates again.
- Admin REST calls go only through `adminApi.js`; client calls only through `clientApi.js`.
- Client socket: connect with `auth: { token: client_token }`.
  - `balance_updated` `{ amount }` -> update the balance and show the credit.
  - `account_locked` -> disconnect, clear `client_token`, return to `/` with the notice.
- No sample data in the app. All data comes from the API.

## Routes (`src/App.jsx`)
- Client (emerald theme): `/`, `/dashboard`
- Admin (indigo/dark theme): `/admin`, `/admin/dashboard`, `/admin/staff`
- Anything else redirects to `/`
- `/dashboard` and `/admin/dashboard` with no stored token redirect to their sign-in page.