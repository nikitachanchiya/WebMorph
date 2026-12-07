# WebMorph API

## Configure

Set `MONGO_URI`, `JWT_SECRET`, and `PORT` in `backend/.env`. `JWT_SECRET` must be at least 32 bytes; the local `.env` has a generated secret. The server waits for Mongoose to connect before opening its HTTP port.

## Start

```bash
cd backend
npm install
npm start
```

Development startup uses the same direct Node process as production. (Node's built-in watcher can exceed the file watcher limit in some macOS workspaces.)

```bash
npm run dev
```

## Seed the demo database

```bash
cd backend
npm run seed
```

The seed adds one demo owner, 30 synthetic customers, eight categories, 50 products, 100 orders, one payment per order, and 40 reviews. All generated names and addresses use demo labels and the reserved `example.test` domain. Records are marked with a stable `webmorph-demo:v1:` seed key and inserted with `$setOnInsert`; reruns do not duplicate or overwrite seeded records. No unseeded records are deleted or updated.

## Create the owner login

Set `INITIAL_OWNER_NAME`, `INITIAL_OWNER_EMAIL`, and `INITIAL_OWNER_PASSWORD` in the ignored `backend/.env`, then run:

```bash
npm run create-owner
```

Use a unique email and a 12–128 character password containing uppercase, lowercase, a number, and a symbol. The script hashes the password. When the demo owner exists, it updates that same user document so existing owner ObjectId references remain intact. It refuses to promote an existing customer or merge another owner account.

Public registration always creates `customer` accounts. Owner account setup is only available through this operator-controlled script.

## Authentication

- `POST /api/auth/register` creates a customer and signs them in.
- `POST /api/auth/login` authenticates either role.
- `GET /api/auth/me` returns the signed-in account.
- `POST /api/auth/logout` clears the HttpOnly session cookie.
- Owner analytics requires an owner session; `GET /api/customer/orders` returns only the authenticated customer's orders.

Sessions use a signed JWT in an HttpOnly, SameSite=Lax cookie. Production cookies are Secure. The frontend sends requests with credentials; configure `FRONTEND_ORIGIN` for the deployed frontend origin.

## Run the frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend uses `VITE_API_URL` when set, otherwise it calls `http://localhost:5002`. Copy `frontend/.env.example` to `frontend/.env` only if the backend uses a different URL.

## Verify

- `GET http://localhost:5002/api/health` reports API and database status.
- In Atlas Data Explorer, open the database named by the URI and inspect `users`, `categories`, `products`, `orders`, `payments`, and `reviews`.
- `GET http://localhost:5002/api/analytics/revenue` returns the current UTC month summary. Optional ISO dates can be supplied as `?from=2026-01-01&to=2026-01-31T23:59:59.999Z`.
- Revenue counts succeeded payments for delivered orders only. Cancelled orders, refunded payments, failed payments, and pending payments do not contribute.

Order items are embedded in `orders` and each item contains a product reference, snapshot name/SKU, quantity, and price. A separate OrderItem collection is not needed by the current application design.
