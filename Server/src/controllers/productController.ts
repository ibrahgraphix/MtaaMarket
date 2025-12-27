// src/controllers/product.controller.ts
import { Request, Response, NextFunction } from "express";
import * as productService from "../services/productService";
export async function createProduct(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    // your auth middleware attaches user payload to req.user
    const user: any = (req as any).user;
    let sellerId =
      user?.sellerId ?? user?.seller_id ?? user?.id ?? user?.sub ?? null;
    if (!sellerId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    // Ensure sellerId is string (UUID)
    sellerId = String(sellerId);
    const { title, price, description, category, isActive } = req.body;
    const imageUrlsRaw = req.body.imageUrls;
    let imageUrls: string[] | undefined;
    try {
      if (imageUrlsRaw) {
        imageUrls =
          typeof imageUrlsRaw === "string"
            ? JSON.parse(imageUrlsRaw)
            : imageUrlsRaw;
      }
    } catch {
      imageUrls = undefined;
    }
    // uploaded files are available via req.files (multer memoryStorage)
    const files = (req as any).files as Express.Multer.File[] | undefined;
    const uploadFiles = files?.map((f) => ({
      buffer: f.buffer as Buffer,
      originalname: f.originalname,
      mimetype: f.mimetype,
    }));
    if (!title || !price || !description || !category) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    const product = await productService.createProductWithImages({
      sellerId,
      title,
      price: Number(price),
      description,
      categoryName: category,
      isActive:
        isActive === undefined
          ? true
          : isActive === "true" || isActive === true,
      imageUrls,
      uploadFiles,
    });
    res.status(201).json({ message: "Product created", product });
  } catch (err: any) {
    console.error("Product creation failed:", err); // Log for debugging
    next(err);
  }
}
export async function updateProduct(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const user: any = (req as any).user;
    let sellerId =
      user?.sellerId ?? user?.seller_id ?? user?.id ?? user?.sub ?? null;
    if (!sellerId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    sellerId = String(sellerId);
    const productId = req.params.id;
    if (!productId) {
      return res.status(400).json({ message: "Product ID required" });
    }
    const { title, price, description, category, isActive } = req.body;
    const imageUrlsRaw = req.body.imageUrls;
    let imageUrls: string[] | undefined;
    try {
      if (imageUrlsRaw) {
        imageUrls =
          typeof imageUrlsRaw === "string"
            ? JSON.parse(imageUrlsRaw)
            : imageUrlsRaw;
      }
    } catch {
      imageUrls = undefined;
    }
    const files = (req as any).files as Express.Multer.File[] | undefined;
    const uploadFiles = files?.map((f) => ({
      buffer: f.buffer as Buffer,
      originalname: f.originalname,
      mimetype: f.mimetype,
    }));
    if (!title || !price || !description || !category) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    const product = await productService.updateProductWithImages({
      productId,
      sellerId,
      title,
      price: Number(price),
      description,
      categoryName: category,
      isActive:
        isActive === undefined
          ? true
          : isActive === "true" || isActive === true,
      imageUrls,
      uploadFiles,
    });
    res.json({ message: "Product updated", product });
  } catch (err: any) {
    console.error("Product update failed:", err); // Log for debugging
    next(err);
  }
}
export async function deleteProduct(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const user: any = (req as any).user;
    let sellerId =
      user?.sellerId ?? user?.seller_id ?? user?.id ?? user?.sub ?? null;
    if (!sellerId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    sellerId = String(sellerId);
    const productId = req.params.id;
    if (!productId) {
      return res.status(400).json({ message: "Product ID required" });
    }
    await productService.deleteProduct({ productId, sellerId });
    res.json({ message: "Product deleted successfully" });
  } catch (err: any) {
    console.error("Product delete failed:", err); // Log for debugging
    next(err);
  }
}
export async function listProducts(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { sellerId, search } = req.query;
    const products = await productService.listProducts({
      sellerId: sellerId as string | undefined,
      search: search as string | undefined,
    });
    res.json(products);
  } catch (err: any) {
    console.error("List products failed:", err); // Log for debugging
    next(err);
  }
}
export async function incrementView(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const productId = req.params.id;
    if (!productId) {
      return res.status(400).json({ message: "Product ID required" });
    }
    const result = await productService.incrementProductView(productId);
    res.json(result);
  } catch (err: any) {
    console.error("Increment view failed:", err); // Log for debugging
    next(err);
  }
}
