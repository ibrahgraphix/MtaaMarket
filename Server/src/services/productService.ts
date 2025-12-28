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
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(destPath, buffer, { contentType, upsert: false });
  if (error) {
    console.error("File upload error:", error);
    throw error;
  }
  const { data } = supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(destPath);
  return data.publicUrl;
}

/* -------------------------
   Product CRUD / listing
   (unchanged above/below)
   ------------------------- */

export async function createProductWithImages(options: {
  sellerId: string;
  title: string;
  price: number;
  description: string;
  categoryName: string;
  isActive?: boolean;
  imageUrls?: string[];
  uploadFiles?: { buffer: Buffer; originalname: string; mimetype?: string }[];
}) {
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
    product = await repo.insertProduct(productPayload);
  } catch (err: any) {
    console.error("Product insert in service failed:", err);
    throw err;
  }
  if (!product || !product.id) {
    const err: any = new Error("Failed to create product");
    err.status = 500;
    throw err;
  }

  const imagesToInsert: ProductImageRow[] = [];
  let position = 0;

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
        console.error("Image upload failed for file:", f.originalname, err);
        continue;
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
      console.error("Product images insert failed:", err);
    }
  }

  const createdProduct = await getProductById(product.id);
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
  imageUrls?: string[];
  uploadFiles?: { buffer: Buffer; originalname: string; mimetype?: string }[];
}) {
  const rawProduct = await repo.findProductById(options.productId);
  if (!rawProduct || rawProduct.seller_id !== options.sellerId) {
    const err: any = new Error("Not authorized to update this product");
    err.status = 403;
    throw err;
  }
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
        continue;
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
    }
  }
  return await getProductById(options.productId);
}

export async function deleteProduct(options: {
  productId: string;
  sellerId: string;
}) {
  const rawProduct = await repo.findProductById(options.productId);
  if (!rawProduct || rawProduct.seller_id !== options.sellerId) {
    const err: any = new Error("Not authorized to delete this product");
    err.status = 403;
    throw err;
  }
  const images = await repo.getProductImagesForProducts([options.productId]);
  for (const img of images) {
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
    }
  }
  await repo.deleteProductImagesByProduct(options.productId);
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
    const sellers = await getSellersWithCounts(sellerIds);
    const imagesByProduct = new Map<string, string[]>();
    for (const img of images) {
      const arr = imagesByProduct.get(img.product_id!) ?? [];
      arr.push(img.image_url);
      imagesByProduct.set(img.product_id!, arr);
    }
    const sellersById = new Map<string, any>();
    for (const s of sellers) sellersById.set(s.id, s);
    const products = raw.map((p: any) => ({
      ...p,
      images: imagesByProduct.get(p.id!) ?? [],
      seller: sellersById.get(p.seller_id) ?? { id: p.seller_id },
    }));
    return products;
  } catch (err: any) {
    console.error("List products in service failed:", err);
    throw err;
  }
}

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

/* -------------------------
   Seller profile helpers
   - robust view counting (support sellers.views_count OR fallback table)
   ------------------------- */

/**
 * Try to find a seller-side column that looks like a view counter.
 * Returns the column name if found, otherwise null.
 */
function detectViewsColumnOnSellerRow(sellerRow: any | null): string | null {
  if (!sellerRow || typeof sellerRow !== "object") return null;
  const keys = Object.keys(sellerRow);
  // search for keys that include 'view' or 'views'
  const candidates = keys.filter((k) => /view/i.test(k));
  if (candidates.length === 0) return null;
  // prefer exact matches
  const preferOrder = [
    "views_count",
    "profile_views",
    "views",
    "profile_view_count",
    "profile_views_count",
  ];
  for (const p of preferOrder) {
    if (candidates.includes(p)) return p;
  }
  // otherwise return the first candidate
  return candidates[0];
}

/**
 * Increment seller profile views:
 *  - if sellers table has a views column (detected dynamically), update it
 *  - otherwise, use fallback table `seller_profile_views` (must exist in DB)
 *
 * Returns { success: boolean, profile_views?: number, seller?: any, message?: string }
 */
export async function incrementSellerProfileView(sellerId: string) {
  try {
    if (!sellerId) {
      const err: any = new Error("Seller id required");
      err.status = 400;
      throw err;
    }

    // 1) fetch seller row (all fields) so we can detect existing column names
    const { data: sellerRow, error: sellerFetchErr } = await supabase
      .from("sellers")
      .select("*")
      .eq("id", sellerId)
      .maybeSingle();

    if (sellerFetchErr) {
      console.error(
        "Failed to fetch seller for views increment:",
        sellerFetchErr
      );
      // continue to try fallback table below
    }

    const viewsColumn = detectViewsColumnOnSellerRow(sellerRow ?? null);

    if (viewsColumn) {
      // increment that column on sellers table
      const currentVal = Number((sellerRow as any)[viewsColumn] ?? 0);
      const newVal = currentVal + 1;
      const { data: updated, error: updateErr } = await supabase
        .from("sellers")
        .update({ [viewsColumn]: newVal })
        .eq("id", sellerId)
        .select()
        .single();
      if (updateErr) {
        console.error("Failed to update seller views column:", updateErr);
        throw updateErr;
      }
      // return normalized
      return {
        success: true,
        profile_views: Number((updated as any)[viewsColumn] ?? newVal),
        seller: updated,
      };
    } else {
      // FALLBACK: use `seller_profile_views` table
      // try to fetch existing row
      const { data: fallbackRow, error: fallbackFetchErr } = await supabase
        .from("seller_profile_views")
        .select("*")
        .eq("seller_id", sellerId)
        .maybeSingle();
      if (fallbackFetchErr) {
        // likely table doesn't exist or other error
        console.error(
          "Failed to fetch seller_profile_views row:",
          fallbackFetchErr
        );
        throw fallbackFetchErr;
      }
      if (fallbackRow) {
        const currentCount = Number(fallbackRow.views_count ?? 0);
        const newCount = currentCount + 1;
        const { data: updatedRow, error: updateFallbackErr } = await supabase
          .from("seller_profile_views")
          .update({
            views_count: newCount,
            updated_at: new Date().toISOString(),
          })
          .eq("seller_id", sellerId)
          .select()
          .single();
        if (updateFallbackErr) {
          console.error(
            "Failed to update seller_profile_views:",
            updateFallbackErr
          );
          throw updateFallbackErr;
        }
        return {
          success: true,
          profile_views: Number((updatedRow as any).views_count ?? newCount),
          seller: sellerRow ?? null,
        };
      } else {
        // insert new row with count = 1
        const insertPayload = {
          seller_id: sellerId,
          views_count: 1,
          updated_at: new Date().toISOString(),
        };
        const { data: inserted, error: insertErr } = await supabase
          .from("seller_profile_views")
          .insert([insertPayload])
          .select()
          .single();
        if (insertErr) {
          console.error(
            "Failed to insert into seller_profile_views:",
            insertErr
          );
          throw insertErr;
        }
        return {
          success: true,
          profile_views: (inserted as any).views_count ?? 1,
          seller: sellerRow ?? null,
        };
      }
    }
  } catch (err: any) {
    console.error("incrementSellerProfileView failed:", err);
    // throw so controller can handle/log and return appropriate status
    throw err;
  }
}

/**
 * Fetch sellers with additional computed fields (product_count, profile_views).
 * This function will:
 *  - load sellers from `sellers`
 *  - compute product_count
 *  - merge profile_views from either sellers row (if column exists) OR fallback table `seller_profile_views`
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

  // Try to fetch fallback counts from seller_profile_views (if table exists)
  let fallbackCounts: Record<string, number> = {};
  try {
    const { data: fallbackRows, error: fbErr } = await supabase
      .from("seller_profile_views")
      .select("seller_id, views_count")
      .in("seller_id", sellerIds);
    if (!fbErr && Array.isArray(fallbackRows)) {
      for (const r of fallbackRows) {
        fallbackCounts[String(r.seller_id)] = Number(r.views_count ?? 0);
      }
    }
  } catch (e) {
    // ignore; fallback table might not exist
  }

  // Build response sellers, prefer using views found on sellers row (if any), otherwise fallbackCounts
  return (sellers || []).map((s: any) => {
    // detect views-like column in this seller row
    const viewKey = detectViewsColumnOnSellerRow(s);
    const profile_views = viewKey
      ? Number(s[viewKey] ?? 0)
      : Number(fallbackCounts[String(s.id)] ?? 0);
    return {
      ...s,
      product_count: countsBySeller[s.id] || 0,
      profile_views,
      city: s.city ?? "N/A",
      region: s.region ?? "N/A",
      phone_number: s.phone_number ?? s.whatsapp_number,
      shop_name: s.shop_name,
      bio: s.bio,
      whatsapp_number: s.whatsapp_number,
    };
  });
}

export async function getSellerById(sellerId: string) {
  if (!sellerId) {
    const err: any = new Error("Seller id required");
    err.status = 400;
    throw err;
  }

  // Fetch seller base info
  const { data: seller, error } = await supabase
    .from("sellers")
    .select("*")
    .eq("id", sellerId)
    .single();

  if (error || !seller) {
    const err: any = new Error("Seller not found");
    err.status = 404;
    throw err;
  }

  // Count active products
  const { count: productCount } = await supabase
    .from("products")
    .select("*", { count: "exact", head: true })
    .eq("seller_id", sellerId)
    .eq("is_active", true)
    .eq("is_blocked", false);

  // Fetch profile views (fallback-safe)
  let profileViews = 0;
  try {
    const { data: viewRow } = await supabase
      .from("seller_profile_views")
      .select("views_count")
      .eq("seller_id", sellerId)
      .maybeSingle();

    profileViews = Number(viewRow?.views_count ?? 0);
  } catch {
    profileViews = 0;
  }

  return {
    ...seller,
    product_count: productCount || 0,
    profile_views: profileViews,
    phone_number: seller.phone_number ?? seller.whatsapp_number,
  };
}
