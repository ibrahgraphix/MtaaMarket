// src/routes/products.routes.ts
import express from "express";
import multer from "multer";
import * as productController from "../controllers/productController";
import * as productService from "../services/productService";
import { requireAuth } from "../middlewares/authMiddleware";
const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
router.get("/products", productController.listProducts);
// New: Fetch single product by ID (public)
router.get("/products/:id", async (req, res, next) => {
  try {
    const productId = req.params.id;
    const product = await productService.getProductById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(product);
  } catch (err) {
    next(err);
  }
});
// New: Increment product view (public, no auth)
router.post("/products/:id/view", productController.incrementView);
router.post(
  "/seller/products",
  requireAuth,
  upload.array("images", 8),
  productController.createProduct
);
router.put(
  "/seller/products/:id",
  requireAuth,
  upload.array("images", 8),
  productController.updateProduct
);
router.delete(
  "/seller/products/:id",
  requireAuth,
  productController.deleteProduct
);
router.get("/seller/:id/products", async (req, res, next) => {
  try {
    const sellerId = req.params.id; // string UUID
    // Use service directly to avoid controller/req mismatch
    const list = await productService.listProducts({ sellerId });
    res.json(list);
  } catch (err) {
    next(err);
  }
});
export default router;
