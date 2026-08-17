# B2B Procurement Platform

A robust B2B Procurement Platform backend built with Node.js, Express, and Prisma. It facilitates connections between buyers and suppliers, managing RFQs (Request For Quotations), quotes, and orders efficiently.

## Tech Stack
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Validation:** express-validator
- **Security:** Helmet, CORS
- **Logging:** Morgan

## Prerequisites
- Node.js (v18+ recommended)
- PostgreSQL database
- npm (or yarn)

## Setup Instructions

Follow these step-by-step instructions to get the platform running locally:

1. **Clone repo**
   ```bash
   git clone <repository-url>
   cd b2b-procurement-platform
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Setup .env file**
   Create a `.env` file in the `backend` directory based on the environment variables table below.
   ```env
   PORT=3000
   NODE_ENV=development
   DATABASE_URL="postgresql://user:password@localhost:5432/b2b_procurement?schema=public"
   JWT_SECRET="your-super-secret-jwt-key"
   JWT_EXPIRES_IN="7d"
   ```

4. **Create PostgreSQL database**
   Ensure your PostgreSQL server is running and create the database named in your `DATABASE_URL`.

5. **Run migrations**
   Apply the database schema using Prisma:
   ```bash
   npm run prisma:migrate
   ```

6. **Generate Prisma client**
   Generate the Prisma client to interact with your database:
   ```bash
   npm run prisma:generate
   ```

7. **Start dev server**
   Start the Express server in development mode:
   ```bash
   npm run dev
   ```

8. **Install frontend dependencies**
   *(Coming soon - frontend instructions will be updated here)*

## API Endpoints

| Module    | Method | Endpoint              | Description                      | Auth Needed |
|-----------|--------|-----------------------|----------------------------------|-------------|
| Health    | GET    | `/api/health`         | Check API health status          | No          |
| Auth      | POST   | `/api/auth/register`  | Register a new user              | No          |
| Auth      | POST   | `/api/auth/login`     | Login user                       | No          |
| Auth      | GET    | `/api/auth/me`        | Get current user profile         | Yes         |
| RFQ       | POST   | `/api/rfq`            | Create a new RFQ                 | Yes (Buyer) |
| RFQ       | GET    | `/api/rfq`            | List RFQs                        | Yes         |
| RFQ       | GET    | `/api/rfq/:id`        | Get RFQ details                  | Yes         |
| Suppliers | GET    | `/api/suppliers`      | List available suppliers         | Yes         |
| Quotes    | POST   | `/api/quotes`         | Submit a quote for an RFQ        | Yes (Supp)  |
| Quotes    | GET    | `/api/quotes`         | List quotes                      | Yes         |
| Orders    | POST   | `/api/orders`         | Create order from accepted quote | Yes (Buyer) |
| Orders    | GET    | `/api/orders`         | Get current user's orders        | Yes         |
| Orders    | GET    | `/api/orders/:id`     | Get full order details           | Yes         |
| Orders    | PATCH  | `/api/orders/:id/status` | Update order status          | Yes         |
| Orders    | PATCH  | `/api/orders/:id/cancel` | Cancel an order              | Yes         |

## Project Structure

```text
b2b-procurement-platform/
├── README.md
└── backend/
    ├── package.json
    ├── prisma/
    │   └── schema.prisma
    └── src/
        ├── config/
        │   ├── database.js
        │   └── env.js
        ├── middleware/
        │   ├── auth.js
        │   ├── errorHandler.js
        │   └── validate.js
        ├── modules/
        │   ├── auth/
        │   ├── orders/
        │   │   ├── order.controller.js
        │   │   ├── order.routes.js
        │   │   └── order.validator.js
        │   ├── quotes/
        │   ├── rfq/
        │   └── suppliers/
        └── server.js
```

## Environment Variables

| Variable        | Description                       | Default        |
|-----------------|-----------------------------------|----------------|
| `PORT`          | Port for the Express server       | `3000`         |
| `NODE_ENV`      | Environment (development/prod)    | `development`  |
| `DATABASE_URL`  | Connection string for PostgreSQL  | -              |
| `JWT_SECRET`    | Secret key for signing JWTs       | -              |
| `JWT_EXPIRES_IN`| Expiration time for JWTs          | `7d`           |

## License
MIT
