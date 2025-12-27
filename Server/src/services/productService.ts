// src/services/productService.ts
import { supabase, PRODUCT_IMAGES_BUCKET } from "../lib/supabase";
import * as repo from "../repositories/productRepo";
import { ProductRow, ProductImageRow } from "../models/product";
import { v4 as uuidv4 } from "uuid";
/**
 * Helper to upload a buffer (file) to Supabase storage and return public URL
 */
async function uploadFileToBucket(
  buffer: Buffer,
  destPath: string,
  contentType?: string
) {
  // upload to bucket from env
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(destPath, buffer, { contentType, upsert: false });
  if (error) {
    console.error("File upload error:", error); // Log for debugging
    throw error;
  }
  const { data } = supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(destPath);
  // getPublicUrl returns { publicUrl }
  return data.publicUrl;
}
export async function createProductWithImages(options: {
  sellerId: string;
  title: string;
  price: number;
  description: string;
  categoryName: string;
  isActive?: boolean;
  imageUrls?: string[]; // external urls pasted by seller
  uploadFiles?: { buffer: Buffer; originalname: string; mimetype?: string }[]; // files uploaded from device
}) {
  let cat: any = null;
  try {
    // 1. look up category
    cat = await repo.findCategoryByName(options.categoryName);
  } catch (err: any) {
    console.error("Category lookup in service failed:", err); // Log for debugging
    throw err;
  }
  if (!cat) {
    const err: any = new Error("Category not found");
    err.status = 400;
    throw err;
  }
  const productPayload: ProductRow = {
    seller_id: options.sellerId,
    category_id: cat.id,
    title: options.title,
    price: options.price,
    description: options.description,
    is_active: options.isActive ?? true,
    is_blocked: false,
    views_count: 0,
  };
  let product: any = null;
  try {
    // 2. insert product
    product = await repo.insertProduct(productPayload);
  } catch (err: any) {
    console.error("Product insert in service failed:", err); // Log for debugging
    throw err;
  }
  if (!product || !product.id) {
    const err: any = new Error("Failed to create product");
    err.status = 500;
    throw err;
  }
  // 3. handle images (uploaded files + pasted URLs)
  const imagesToInsert: ProductImageRow[] = [];
  let position = 0;
  // external urls (already hosted)
  if (Array.isArray(options.imageUrls) && options.imageUrls.length > 0) {
    for (const url of options.imageUrls) {
      if (!url || !String(url).trim()) continue;
      imagesToInsert.push({
        product_id: product.id,
        image_url: String(url).trim(),
        position: position++,
      });
    }
  }
  // uploaded files -> upload to supabase storage
  if (Array.isArray(options.uploadFiles) && options.uploadFiles.length > 0) {
    for (const f of options.uploadFiles) {
      const ext = f.originalname.split(".").pop() ?? "bin";
      const filename = `${options.sellerId}/${
        product.id
      }/${Date.now()}-${uuidv4()}.${ext}`;
      let publicUrl: string;
      try {
        publicUrl = await uploadFileToBucket(f.buffer, filename, f.mimetype);
      } catch (err: any) {
        console.error("Image upload failed for file:", f.originalname, err); // Log for debugging
        continue; // Skip this file, don't fail the whole product
      }
      imagesToInsert.push({
        product_id: product.id,
        image_url: publicUrl,
        position: position++,
      });
    }
  }
  if (imagesToInsert.length > 0) {
    try {
      await repo.insertProductImages(imagesToInsert);
    } catch (err: any) {
      console.error("Product images insert failed:", err); // Log, but don't fail product creation
    }
  }
  // fetch product again (or just return product + images)
  const createdProduct = await getProductById(product.id); // Use enriched fetch
  return createdProduct;
}
export async function updateProductWithImages(options: {
  productId: string;
  sellerId: string;
  title: string;
  price: number;
  description: string;
  categoryName: string;
  isActive?: boolean;
  imageUrls?: string[]; // kept + pasted urls
  uploadFiles?: { buffer: Buffer; originalname: string; mimetype?: string }[]; // new files
}) {
  // Verify ownership
  const rawProduct = await repo.findProductById(options.productId);
  if (!rawProduct || rawProduct.seller_id !== options.sellerId) {
    const err: any = new Error("Not authorized to update this product");
    err.status = 403;
    throw err;
  }
  // Lookup category
  let cat: any = null;
  try {
    cat = await repo.findCategoryByName(options.categoryName);
  } catch (err: any) {
    console.error("Category lookup in service failed:", err);
    throw err;
  }
  if (!cat) {
    const err: any = new Error("Category not found");
    err.status = 400;
    throw err;
  }
  // Update product
  const updatePayload: Partial<ProductRow> = {
    title: options.title,
    price: options.price,
    description: options.description,
    category_id: cat.id,
    is_active: options.isActive ?? true,
  };
  try {
    await repo.updateProduct(options.productId, updatePayload);
  } catch (err: any) {
    console.error("Product update in service failed:", err);
    throw err;
  }
  // Handle images: delete all old, insert new
  await repo.deleteProductImagesByProduct(options.productId);
  const newImageUrls: string[] = options.imageUrls
    ? [...options.imageUrls]
    : [];
  if (options.uploadFiles && options.uploadFiles.length > 0) {
    for (const f of options.uploadFiles) {
      const ext = f.originalname.split(".").pop() ?? "bin";
      const filename = `${options.sellerId}/${
        options.productId
      }/${Date.now()}-${uuidv4()}.${ext}`;
      let publicUrl: string;
      try {
        publicUrl = await uploadFileToBucket(f.buffer, filename, f.mimetype);
        newImageUrls.push(publicUrl);
      } catch (err: any) {
        console.error("Image upload failed for file:", f.originalname, err);
        continue; // Skip this file
      }
    }
  }
  if (newImageUrls.length > 0) {
    const imagesToInsert: ProductImageRow[] = newImageUrls.map((url, i) => ({
      product_id: options.productId,
      image_url: url,
      position: i,
    }));
    try {
      await repo.insertProductImages(imagesToInsert);
    } catch (err: any) {
      console.error("Product images insert failed:", err);
      // Don't fail the update, just log
    }
  }
  // Return enriched updated product
  return await getProductById(options.productId);
}
export async function deleteProduct(options: {
  productId: string;
  sellerId: string;
}) {
  // Verify ownership
  const rawProduct = await repo.findProductById(options.productId);
  if (!rawProduct || rawProduct.seller_id !== options.sellerId) {
    const err: any = new Error("Not authorized to delete this product");
    err.status = 403;
    throw err;
  }
  // Get images to delete from storage
  const images = await repo.getProductImagesForProducts([options.productId]);
  for (const img of images) {
    // Check if it's an uploaded image from our bucket
    try {
      const url = new URL(img.image_url);
      const parts = url.pathname.split("/");
      const publicIndex = parts.indexOf("public");
      if (
        publicIndex !== -1 &&
        parts[publicIndex + 1] === PRODUCT_IMAGES_BUCKET
      ) {
        const filePath = parts.slice(publicIndex + 2).join("/");
        await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([filePath]);
      }
    } catch (parseErr) {
      console.error(
        "Failed to parse image URL for deletion:",
        img.image_url,
        parseErr
      );
      // Skip if can't parse
    }
  }
  // Delete images from DB
  await repo.deleteProductImagesByProduct(options.productId);
  // Delete product from DB
  await repo.deleteProduct(options.productId);
}
export async function listProducts(filters: {
  sellerId?: string | null;
  search?: string;
}) {
  try {
    const raw = await repo.getProducts({
      sellerId: filters.sellerId,
      search: filters.search,
    });
    const ids = raw.map((p: any) => p.id) as string[];
    const images = await repo.getProductImagesForProducts(ids);
    const sellerIds = Array.from(new Set(raw.map((p: any) => p.seller_id)));
    // Fetch sellers with enriched data
    const sellers = await getSellersWithCounts(sellerIds);
    // map images by product
    const imagesByProduct = new Map<string, string[]>();
    for (const img of images) {
      const arr = imagesByProduct.get(img.product_id!) ?? [];
      arr.push(img.image_url);
      imagesByProduct.set(img.product_id!, arr);
    }
    const sellersById = new Map<string, any>();
    for (const s of sellers) sellersById.set(s.id, s);
    // assemble final products
    const products = raw.map((p: any) => ({
      ...p,
      images: imagesByProduct.get(p.id!) ?? [],
      seller: sellersById.get(p.seller_id) ?? { id: p.seller_id },
    }));
    return products;
  } catch (err: any) {
    console.error("List products in service failed:", err); // Log for debugging
    throw err;
  }
}
/**
 * Fetch single product by ID, enriched with images and seller
 */
export async function getProductById(productId: string) {
  try {
    const rawProduct = await repo.findProductById(productId);
    if (!rawProduct) {
      const err: any = new Error("Product not found");
      err.status = 404;
      throw err;
    }
    const images = await repo.getProductImagesForProducts([productId]);
    const sellers = await getSellersWithCounts([rawProduct.seller_id]);
    // map images
    const imagesByProduct = new Map<string, string[]>();
    for (const img of images) {
      const arr = imagesByProduct.get(img.product_id!) ?? [];
      arr.push(img.image_url);
      imagesByProduct.set(img.product_id!, arr);
    }
    const sellersById = new Map<string, any>();
    for (const s of sellers) sellersById.set(s.id, s);
    const product = {
      ...rawProduct,
      images: imagesByProduct.get(productId) ?? [],
      seller: sellersById.get(rawProduct.seller_id) ?? {
        id: rawProduct.seller_id,
      },
    };
    return product;
  } catch (err: any) {
    console.error("Get product by ID failed:", err);
    throw err;
  }
}
/**
 * Increment product view count (public)
 */
export async function incrementProductView(productId: string) {
  try {
    const updatedProduct = await repo.incrementProductViews(productId);
    if (!updatedProduct) {
      const err: any = new Error("Product not found");
      err.status = 404;
      throw err;
    }
    return { success: true, views: updatedProduct.views_count };
  } catch (err: any) {
    console.error("Increment product view in service failed:", err);
    throw err;
  }
}
/**
 * Fetch sellers with additional computed fields (product_count, profile_views)
 */
async function getSellersWithCounts(sellerIds: string[]) {
  if (sellerIds.length === 0) return [];
  // Base sellers
  const { data: sellers, error: sellerError } = await supabase
    .from("sellers")
    .select("*")
    .in("id", sellerIds);
  if (sellerError) {
    console.error("Get sellers error:", sellerError);
    throw sellerError;
  }
  // Count products per seller (avoid .group, use JS count)
  const { data: allProducts, error: countError } = await supabase
    .from("products")
    .select("seller_id")
    .eq("is_active", true)
    .eq("is_blocked", false)
    .in("seller_id", sellerIds);
  if (countError) {
    console.error("Product count error:", countError);
    throw countError;
  }
  const countsBySeller = (allProducts || []).reduce((acc: any, p: any) => {
    acc[p.seller_id] = (acc[p.seller_id] || 0) + 1;
    return acc;
  }, {});
  // For profile_views, assume a views_count on sellers table or compute from another table if exists
  // Placeholder: set to 0 if not in DB
  return (sellers || []).map((s: any) => ({
    ...s,
    product_count: countsBySeller[s.id] || 0,
    profile_views: s.views_count || 0, // Assume DB has views_count on sellers
    city: s.city || "N/A",
    region: s.region || "N/A",
    phone_number: s.phone_number || s.whatsapp_number, // Fallback
    shop_name: s.shop_name,
    bio: s.bio,
    whatsapp_number: s.whatsapp_number,
  }));
}
