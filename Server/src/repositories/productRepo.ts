// src/repositories/product.repository.ts
import { supabase } from "../lib/supabase";
import {
  ProductRow,
  ProductImageRow,
  CategoryRow,
  SellerRow,
} from "../models/product";

export async function findCategoryByName(
  name: string
): Promise<CategoryRow | null> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .ilike("name", `%${name}%`)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("Category lookup error:", error);
    throw error;
  }
  return data ?? null;
}

export async function insertProduct(product: ProductRow) {
  const { data, error } = await supabase
    .from("products")
    .insert([product])
    .select()
    .single();
  if (error) {
    console.error("Product insert error:", error);
    throw error;
  }
  return data;
}

export async function updateProduct(
  productId: string,
  payload: Partial<ProductRow>
) {
  const { data, error } = await supabase
    .from("products")
    .update(payload)
    .eq("id", productId)
    .select()
    .single();
  if (error) {
    console.error("Product update error:", error);
    throw error;
  }
  return data;
}

export async function incrementProductViews(productId: string) {
  const { data: currentProduct, error: fetchError } = await supabase
    .from("products")
    .select("views_count")
    .eq("id", productId)
    .single();
  if (fetchError || !currentProduct) {
    console.error("Failed to fetch product for view increment:", fetchError);
    throw fetchError || new Error("Product not found");
  }
  const newViews = (currentProduct.views_count || 0) + 1;
  const { data: updatedProduct, error: updateError } = await supabase
    .from("products")
    .update({ views_count: newViews })
    .eq("id", productId)
    .select()
    .single();
  if (updateError) {
    console.error("Failed to update product views:", updateError);
    throw updateError;
  }
  return updatedProduct;
}

export async function deleteProduct(productId: string) {
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);
  if (error) {
    console.error("Delete product error:", error);
    throw error;
  }
  return true;
}

export async function insertProductImages(images: ProductImageRow[]) {
  const { data, error } = await supabase
    .from("product_images")
    .insert(images)
    .select();
  if (error) {
    console.error("Product images insert error:", error);
    throw error;
  }
  return data;
}

export async function deleteProductImagesByProduct(productId: string) {
  const { error } = await supabase
    .from("product_images")
    .delete()
    .eq("product_id", productId);
  if (error) {
    console.error("Delete product images error:", error);
    throw error;
  }
  return true;
}

export async function getProducts(filters: {
  sellerId?: string | null;
  search?: string;
  categoryId?: string | null;
}) {
  const { sellerId, search } = filters;
  // fetch products (active & not blocked)
  let query = supabase
    .from("products")
    .select(
      `
      id, seller_id, category_id, title, price, description, is_active, is_blocked, views_count, created_at, updated_at,
      categories!inner(name)
    `
    )
    .eq("is_active", true)
    .eq("is_blocked", false);
  if (sellerId) query = query.eq("seller_id", sellerId);
  if (search) query = query.ilike("title", `%${search}%`);
  const { data, error } = await query;
  if (error) {
    console.error("Get products error:", error);
    throw error;
  }
  return data ?? [];
}

export async function getProductImagesForProducts(productIds: string[]) {
  if (productIds.length === 0) return [];
  const { data, error } = await supabase
    .from("product_images")
    .select("*")
    .in("product_id", productIds)
    .order("position", { ascending: true });
  if (error) {
    console.error("Get product images error:", error);
    throw error;
  }
  return data ?? [];
}

export async function getSellersByIds(sellerIds: string[]) {
  if (sellerIds.length === 0) return [];
  const { data, error } = await supabase
    .from("sellers")
    .select("*")
    .in("id", sellerIds);
  if (error) {
    console.error("Get sellers error:", error);
    throw error;
  }
  return data ?? [];
}

export async function findProductById(productId: string) {
  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id, seller_id, category_id, title, price, description, is_active, is_blocked, views_count, created_at, updated_at,
      categories!inner(name)
    `
    )
    .eq("id", productId)
    .maybeSingle();
  if (error) {
    console.error("Find product error:", error);
    throw error;
  }
  return data ?? null;
}

/* -------------------------
   Admin helper: get all products (no active/block filters)
   ------------------------- */
export async function adminGetAllProducts() {
  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id, seller_id, category_id, title, price, description, is_active, is_blocked, views_count, created_at, updated_at,
      categories!inner(name)
    `
    )
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Admin get all products error:", error);
    throw error;
  }
  return data ?? [];
}
