# Ecommerce App UI Showcase

This is a code bundle for Ecommerce App UI Showcase. The original project is available at https://www.figma.com/design/nwmujfRxA5JRezhQ66YOa9/Ecommerce-App-UI-Showcase.

## Running the code

Run `npm i` to install the dependencies.

Run `npm run dev` to start the development server.

Server/
├─ src/
│ ├─ controllers/
│ │ ├─ authController.ts # Login / Register
│ │ ├─ productController.ts # CRUD + search/filter/sort
│ │ ├─ sellerController.ts # Seller dashboard & analytics
│ │ └─ adminController.ts # Admin dashboard & moderation
│ ├─ services/
│ │ ├─ authService.ts
│ │ ├─ productService.ts
│ │ ├─ sellerService.ts
│ │ └─ adminService.ts
│ ├─ repositories/
│ │ ├─ userRepo.ts
│ │ ├─ productRepo.ts
│ │ └─ analyticsRepo.ts
│ ├─ models/
│ │ ├─ user.ts
│ │ ├─ product.ts
│ │ └─ analytics.ts
│ ├─ middlewares/
│ │ ├─ authMiddleware.ts
│ │ └─ errorHandler.ts
│ ├─ utils/
│ │ ├─ hash.ts
│ │ └─ jwt.ts
│ ├─ routes/
│ │ └─ index.ts
│ └─ app.ts
├─ tsconfig.json
├─ package.json
└─ migrations/
└─ init.sql
