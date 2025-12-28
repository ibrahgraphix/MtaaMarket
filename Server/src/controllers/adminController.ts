// src/controllers/adminController.ts
import { Request, Response } from "express";
import * as productRepo from "../repositories/productRepo";
import sellerRepo from "../repositories/sellerRepo";
import { verifyJwt } from "../utils/jwt";

/**
 * Helper: attach images array to each product using productRepo.getProductImagesForProducts
 */
async function attachImagesToProducts(products: any[]) {
  if (!Array.isArray(products) || products.length === 0) return [];
  const ids = products.map((p) => p.id).filter(Boolean);
  try {
    const images = await productRepo.getProductImagesForProducts(ids);
    const imagesByProduct = new Map<string, string[]>();
    for (const img of images) {
      const pid = String(img.product_id);
      const arr = imagesByProduct.get(pid) ?? [];
      arr.push(img.image_url);
      imagesByProduct.set(pid, arr);
    }
    return products.map((p) => ({
      ...p,
      images: imagesByProduct.get(String(p.id)) ?? [],
    }));
  } catch (err) {
    // if images fetch fails, return products with empty images arrays
    console.error("attachImagesToProducts error:", err);
    return products.map((p) => ({ ...p, images: [] }));
  }
}

/* --------------------------------
   Admin controllers (modified)
   -------------------------------- */

export async function getAllProducts(req: Request, res: Response) {
  try {
    const products = await productRepo.adminGetAllProducts();
    const productsWithImages = await attachImagesToProducts(products);
    return res.json({ products: productsWithImages });
  } catch (err) {
    console.error("Admin getAllProducts error:", err);
    return res.status(500).json({ message: "Failed to fetch products" });
  }
}

export async function unpublishProduct(req: Request, res: Response) {
  try {
    const productId = String(req.params.id);
    const updated = await productRepo.updateProduct(productId, {
      is_active: false,
    });
    return res.json({ message: "Product unpublished", product: updated });
  } catch (err: any) {
    console.error("Admin unpublishProduct error:", err);
    const status = err?.status || 500;
    return res
      .status(status)
      .json({ message: err?.message || "Failed to unpublish product" });
  }
}

export async function deleteProduct(req: Request, res: Response) {
  try {
    const productId = String(req.params.id);
    await productRepo.deleteProduct(productId);
    return res.json({ message: "Product deleted" });
  } catch (err: any) {
    console.error("Admin deleteProduct error:", err);
    const status = err?.status || 500;
    return res
      .status(status)
      .json({ message: err?.message || "Failed to delete product" });
  }
}

export async function getAllSellers(req: Request, res: Response) {
  try {
    const sellers = await sellerRepo.getAllSellers();
    return res.json({ sellers });
  } catch (err) {
    console.error("Admin getAllSellers error:", err);
    return res.status(500).json({ message: "Failed to fetch sellers" });
  }
}

export async function blockSeller(req: Request, res: Response) {
  try {
    const id = req.params.id;
    const updated = await sellerRepo.updateIsBlocked(id, true);
    return res.json({ message: "Seller blocked", seller: updated });
  } catch (err: any) {
    console.error("Admin blockSeller error:", err);
    const status = err?.status || 500;
    return res
      .status(status)
      .json({ message: err?.message || "Failed to block seller" });
  }
}

export async function unblockSeller(req: Request, res: Response) {
  try {
    const id = req.params.id;
    const updated = await sellerRepo.updateIsBlocked(id, false);
    return res.json({ message: "Seller unblocked", seller: updated });
  } catch (err: any) {
    console.error("Admin unblockSeller error:", err);
    const status = err?.status || 500;
    return res
      .status(status)
      .json({ message: err?.message || "Failed to unblock seller" });
  }
}

/**
 * SSE stream for admin real-time updates.
 * Accepts token via Authorization header or ?token=...
 * Sends products with attached images.
 */
export async function adminStream(req: Request, res: Response) {
  try {
    const authHeader = (req.headers.authorization as string) || "";
    const tokenFromQuery = (req.query.token as string) || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : tokenFromQuery || authHeader;

    if (!token) {
      res.status(401).json({ message: "Missing token" });
      return;
    }

    // verify token
    let payload: any;
    try {
      payload = verifyJwt(token);
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    // try to resolve seller row (by id then phone then email)
    let seller: any = null;
    const maybeId =
      payload?.sellerId ??
      payload?.seller_id ??
      payload?.id ??
      payload?.userId ??
      payload?.user?.id ??
      payload?.sub;
    if (maybeId !== null && maybeId !== undefined) {
      try {
        seller = await sellerRepo.findById(maybeId);
      } catch (e) {
        console.warn("adminStream: findById error (non-fatal):", e);
      }
    }

    if (!seller) {
      if (payload?.phone || payload?.whatsapp_number || payload?.phone_number) {
        const phone =
          payload?.phone ?? payload?.whatsapp_number ?? payload?.phone_number;
        seller = await sellerRepo.findByPhone(String(phone));
      }
    }
    if (!seller && payload?.email) {
      seller = await sellerRepo.findByEmail(String(payload.email));
    }

    if (!seller) {
      return res.status(403).json({ message: "Forbidden: seller not found" });
    }

    // check admin rights (is_super_admin or phone fallback)
    if ((seller as any).is_super_admin !== true) {
      const SUPER_ADMIN_PHONE = "+255626178632";
      const stored = (seller.phone || "")
        .replace(/\s+/g, "")
        .replace(/[^\d+]/g, "");
      const normalizedSuper = SUPER_ADMIN_PHONE.replace(/\s+/g, "").replace(
        /[^\d+]/g,
        ""
      );
      const last9 = normalizedSuper.replace(/\D/g, "").slice(-9);
      const storedDigits = stored.replace(/\D/g, "");
      if (!(stored === normalizedSuper || storedDigits.endsWith(last9))) {
        return res.status(403).json({ message: "Forbidden: not super admin" });
      }
    }

    // OK -> open SSE
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });

    let closed = false;

    const sendSnapshot = async () => {
      try {
        const products = await productRepo.adminGetAllProducts();
        const productsWithImages = await attachImagesToProducts(products);
        const sellers = await sellerRepo.getAllSellers();
        const payloadToSend = { products: productsWithImages, sellers };
        res.write(`data: ${JSON.stringify(payloadToSend)}\n\n`);
      } catch (err) {
        console.error("adminStream: snapshot error", err);
        res.write(`data: ${JSON.stringify({ error: "snapshot_error" })}\n\n`);
      }
    };

    // initial snapshot + interval
    await sendSnapshot();
    const interval = setInterval(() => {
      if (closed) return;
      sendSnapshot();
    }, 5000);

    req.on("close", () => {
      closed = true;
      clearInterval(interval);
    });
  } catch (err) {
    console.error("adminStream generic error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}

export default {
  getAllProducts,
  unpublishProduct,
  deleteProduct,
  getAllSellers,
  blockSeller,
  unblockSeller,
  adminStream,
};
