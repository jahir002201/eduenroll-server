# EduEnroll – Backend

EduEnroll is a course enrollment and management platform built with Node.js, Express, TypeScript, PostgreSQL, and Prisma ORM.

## Features

- JWT-based authentication and authorization
- Google OAuth authentication
- Role-based access control (Student, Instructor, Admin)
- Course and category management
- Course search, filtering, sorting, and pagination
- Student course enrollment
- SSLCommerz sandbox payment integration
- Payment history and status management
- Course reviews and ratings
- Admin dashboard and user management
- User blocking and role management
- Input validation and error handling

## Technology Stack

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- JWT Authentication
- Google OAuth
- Zod
- SSLCommerz

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/jahir002201/eduenroll-server.git
cd eduenroll-server
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file using `.env.example`.

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000

DATABASE_URL="postgresql://postgres:YOUR_DB_PASSWORD@localhost:5432/eduenroll?schema=public"

JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

GOOGLE_CLIENT_ID=your_google_client_id

SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASSWORD=your_store_password
SSLCOMMERZ_BASE_URL=https://sandbox.sslcommerz.com
```

### 4. Generate Prisma Client

```bash
npm run db:generate
```

### 5. Run database migrations

```bash
npm run db:migrate
```

### 6. Start development server

```bash
npm run dev
```

Backend server:

`http://localhost:5000`

and live Link: `https://eduenroll-server.vercel.app`

API base URL:

`http://localhost:5000/api/v1`

and live API base URL: `https://eduenroll-server.vercel.app/api/v1`

## API Modules

| Module | Endpoint |
|---|---|
| Authentication | `/api/v1/auth` |
| Categories | `/api/v1/categories` |
| Courses | `/api/v1/courses` |
| Enrollments | `/api/v1/enrollments` |
| Payments | `/api/v1/payments` |
| Users | `/api/v1/users` |
| Reviews | `/api/v1/reviews` |

## User Roles

- **Student:** Browse courses, enroll, make payments, and submit reviews.
- **Instructor:** Create, update, publish, and manage courses and students.
- **Admin:** Manage users, roles, courses, enrollments, payments, and platform statistics.

## Payment Integration

EduEnroll integrates SSLCommerz Sandbox for payment processing.

Payment status is verified on the backend using SSLCommerz validation. A frontend redirect alone does not confirm a successful payment.

For complete sandbox callback testing, configure a publicly accessible HTTPS URL.

## Available Scripts

```bash
npm run dev
npm run build
npm start
npm run db:generate
npm run db:migrate
```

## Security

- Password hashing
- JWT access and refresh tokens
- HTTP-only refresh token cookie
- Role-based authorization
- Ownership validation
- Server-side payment verification
- Environment-based secret management

## Author

**Md Jahirul Islam**

