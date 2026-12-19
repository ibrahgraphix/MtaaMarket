# MtaaMarket

## 1. Overview

MtaaMarket is a full-stack, multi-vendor e-commerce marketplace that allows independent sellers to create online shops, publish products, and manage their listings while customers browse products from different sellers.

The platform provides separate workflows for customers, sellers, and administrators, supported by a React frontend and a Node.js REST API.

The project focuses on marketplace functionality, seller management, product administration, image handling, and secure authentication.

## 2. Core Features

### Customer Experience
- Browse products published by different sellers.
- Search products by title.
- Filter products by category and price range.
- Sort products by latest listings or price.
- View detailed product information, images, and seller profiles.
- Track product and seller profile views.
- Share product information through WhatsApp or copy a share link.
- Access seller contact information.

### Seller Management
- Register and authenticate using phone number and password.
- Complete seller profiles with shop name, location, and contact information.
- Create, edit, and delete product listings.
- Upload multiple product images or provide image URLs.
- Manage shop information and view product performance.
- Monitor product views and seller profile views.

### Administration
- Access a dedicated administration dashboard.
- View registered sellers and published products.
- Block and unblock seller accounts.
- Unpublish or delete product listings.
- Receive dashboard updates through Server-Sent Events (SSE).

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript |
| Build Tool | Vite |
| Routing | React Router |
| UI Components | Radix UI, Lucide React |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Language | TypeScript |
| Database | PostgreSQL |
| Database Driver | node-postgres (`pg`) |
| Image Storage | Supabase Storage |
| Authentication | JSON Web Tokens (JWT) |
| Password Security | bcrypt |
| File Uploads | Multer |
| Additional Libraries | UUID, Slugify |

## 4. System Architecture

MtaaMarket follows a client-server architecture with a structured backend that separates HTTP routing, controllers, business logic, and database access.

```mermaid
flowchart TD
    A[Customer / Seller / Admin] --> B[React + TypeScript Frontend]
    B --> C[Express REST API]
    C --> D[Authentication Middleware]
    D --> E[Route Controllers]
    E --> F[Service Layer]
    F --> G[Repository Layer]
    G --> H[(PostgreSQL Database)]
    F --> I[Supabase Storage]
    C --> J[Global Error Handler]
```

### Frontend Layer
The React application provides the user interface for product discovery, seller operations, authentication, and administration.

### API Layer
Express handles incoming HTTP requests, applies middleware, and directs requests to the appropriate controllers.

### Business Logic Layer
Services implement application operations, including product creation, seller management, image handling, and data retrieval.

### Data Layer
Repository modules encapsulate PostgreSQL queries, while Supabase Storage manages uploaded product images.

## 5. Authentication & Authorization

The application uses JWT-based authentication to secure seller operations.

**Authentication flow:**
1. A seller registers with their name, email, phone number, and password.
2. The backend hashes the password using bcrypt before storing it.
3. Sellers authenticate using their phone number and password.
4. The server verifies credentials and issues a signed JWT.
5. Protected requests include the token in the Authorization header.

**Authorization mechanisms:**
- Bearer-token authentication through Express middleware.
- Protected seller registration and product-management operations.
- Seller ownership checks before product updates.
- Dedicated super-administrator authorization checks.
- Blocked seller accounts are prevented from logging in.

## 6. Database Architecture

MtaaMarket uses PostgreSQL for persistent application data and Supabase Storage for product images.

The backend connects to PostgreSQL through the `pg` connection pool and organizes database operations into repository modules.

### Main Data Models

| Model | Responsibility |
|---|---|
| Sellers | Seller accounts, shop information, contact details, and account status |
| Products | Product information, pricing, seller ownership, category, and visibility |
| Product Images | Image URLs and their display positions |
| Categories | Product classification |

### Data Relationships

- A seller can publish multiple products.
- Each product belongs to a seller.
- Each product is associated with a category.
- Products can have multiple associated images.

### Storage Architecture

Product image files are uploaded to a configured Supabase Storage bucket. Their public URLs are then associated with product records through the repository layer.

## 7. REST API Architecture

The backend exposes REST endpoints for authentication, seller operations, product management, and administration.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register a seller |
| POST | `/api/auth/login` | Authenticate a seller |

### Seller Operations

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/seller/register` | Complete seller profile |
| GET | `/api/seller/:id` | Retrieve seller profile |
| POST | `/api/seller/:id/view` | Increment seller profile views |
| GET | `/api/seller/:id/products` | Retrieve seller products |

### Product Operations

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Retrieve product listings |
| GET | `/api/products/:id` | Retrieve product details |
| POST | `/api/products/:id/view` | Increment product views |
| POST | `/api/seller/products` | Create a product |
| PUT | `/api/seller/products/:id` | Update a product |
| DELETE | `/api/seller/products/:id` | Delete a product |

### Administration

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/products` | Retrieve all products |
| PATCH | `/api/admin/products/:id/unpublish` | Unpublish a product |
| DELETE | `/api/admin/products/:id` | Delete a product |
| GET | `/api/admin/sellers` | Retrieve all sellers |
| PATCH | `/api/admin/sellers/:id/block` | Block a seller |
| PATCH | `/api/admin/sellers/:id/unblock` | Unblock a seller |
| GET | `/api/admin/stream` | Receive administration updates through SSE |

## 8. Project Structure

The repository separates the frontend and backend into independent applications.

```text
MtaaMarket/
│
├── Client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   ├── products/
│   │   │   ├── seller/
│   │   │   └── ui/
│   │   ├── data/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── Server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── lib/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── app.ts
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

## 9. Deployment Architecture

The application is designed as two separately deployable components:

- **Frontend:** A Vite-built React application that can be hosted on a static frontend hosting platform.
- **Backend:** A Node.js and Express application that runs as an independent API service.
- **Database:** A PostgreSQL instance configured through environment variables.
- **Image Storage:** Supabase Storage for product image uploads.

The frontend communicates with the backend using the configurable `VITE_API_BASE` variable. Backend CORS configuration controls which frontend origins can access the API.

## 10. Local Development Setup

### Prerequisites

- Node.js and npm
- PostgreSQL database
- Supabase project with a configured storage bucket

### 1. Clone the repository

```bash
git clone https://github.com/ibrahgraphix/MtaaMarket.git
cd MtaaMarket
```

### 2. Configure the backend

```bash
cd Server
npm install
```

Create a `.env` file in the `Server` directory:

```env
PORT=4000

DATABASE_URL=your_postgresql_connection_string

# Alternatively, configure individual database parameters
DB_HOST=your_database_host
DB_PORT=5432
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=your_database_name

JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRES_IN=7d
BCRYPT_SALT_ROUNDS=10

SUPABASE_URL=your_supabase_project_url
SUPABASE_KEY=your_supabase_service_role_key
SUPABASE_BUCKET=product-images

CORS_ORIGINS=http://localhost:5173
```

Use a secure secret and keep database credentials and Supabase service-role keys private.

Start the backend development server:

```bash
npm run dev
```

### 3. Configure the frontend

Open another terminal:

```bash
cd Client
npm install
```

Create a `.env` file in the `Client` directory:

```env
VITE_API_BASE=http://localhost:4000
```

Start the frontend:

```bash
npm run dev
```

The frontend and backend can now run independently during local development.

### 4. Production builds

Frontend:

```bash
npm run build
```

Backend:

```bash
npm run build
npm start
```

## 11. Engineering Considerations

The project demonstrates several practical full-stack engineering patterns:

- **Separation of concerns:** Routes, controllers, services, repositories, and models have distinct responsibilities.
- **Typed development:** TypeScript is used across the frontend and backend.
- **Authentication security:** Password hashing and JWT verification protect account operations.
- **Access control:** Seller ownership validation and administrator authorization restrict sensitive operations.
- **Database connection management:** PostgreSQL connections are managed through a connection pool.
- **File handling:** Multer processes image uploads before files are stored in Supabase Storage.
- **API error handling:** A centralized Express error handler manages application errors.
- **CORS configuration:** Allowed frontend origins are configurable through environment variables.
- **Real-time updates:** Server-Sent Events provide an update channel for the administration dashboard.

## 12. Future Improvements

Potential areas for further development include:

- Implement a complete order management and checkout workflow.
- Integrate secure online and mobile payment processing.
- Introduce order tracking and purchase history.
- Add automated seller verification workflows.
- Expand product inventory and stock management.
- Introduce automated backend and frontend testing.
- Add API documentation and request validation.
- Improve observability through structured logging and monitoring.
- Introduce pagination and caching for larger product catalogues.

## 13. Author

**Ibrahim Suphian Shelukindo**

Full-Stack Developer

- GitHub: [@ibrahgraphix](https://github.com/ibrahgraphix)
- LinkedIn: [Ibrahim Shelukindo](https://www.linkedin.com/in/ibrahim-shelukindo-a8a496225/)
