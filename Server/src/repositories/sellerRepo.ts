// src/repositories/sellerRepo.ts
import { query } from "../utils/db";
import { SellerInsertRow, SellerRow } from "../models/sellers";

/**
 * All ID-based queries below compare id::text = $1 so they are tolerant
 * when the parameter is a UUID string, numeric string, or other text.
 *
 * This avoids Postgres trying to cast a numeric string to uuid and failing.
 */

async function create(data: SellerInsertRow): Promise<SellerRow> {
  const q = `
    INSERT INTO sellers
      (shop_name, shop_slug, owner_name, phone, whatsapp_number, email, password_hash, max_products, is_verified, is_blocked, is_profile_complete, bio, region, city, street, created_at, updated_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, now(), now())
    RETURNING *
  `;
  const values = [
    data.shop_name ?? null,
    data.shop_slug ?? null,
    data.owner_name,
    data.phone,
    data.whatsapp_number ?? null,
    data.email,
    data.password_hash,
    data.max_products ?? 100,
    data.is_verified ?? false,
    data.is_blocked ?? false,
    data.is_profile_complete ?? false,
    data.bio ?? null,
    data.region ?? null,
    data.city ?? null,
    data.street ?? null,
  ];
  const res = await query<SellerRow>(q, values);
  return res.rows[0];
}

async function findByEmail(email: string): Promise<SellerRow | null> {
  const res = await query<SellerRow>(
    "SELECT * FROM sellers WHERE email = $1 LIMIT 1",
    [email]
  );
  return res.rows[0] ?? null;
}

async function findByPhone(phone: string): Promise<SellerRow | null> {
  const res = await query<SellerRow>(
    "SELECT * FROM sellers WHERE phone = $1 LIMIT 1",
    [phone]
  );
  return res.rows[0] ?? null;
}

/**
 * Tolerant findById: compare id::text to avoid uuid parse issues.
 * Accepts either numeric or string input.
 */
async function findById(id: string | number): Promise<SellerRow | null> {
  const res = await query<SellerRow>(
    "SELECT * FROM sellers WHERE id::text = $1 LIMIT 1",
    [String(id)]
  );
  return res.rows[0] ?? null;
}

/**
 * Complete seller profile (update fields). Returns updated seller row.
 * Use id::text in WHERE clause for robustness.
 */
async function completeProfile(
  sellerId: string | number,
  payload: {
    shop_name: string;
    shop_slug: string;
    whatsapp_number?: string | null;
    bio?: string | null;
    region?: string | null;
    city?: string | null;
    street?: string | null;
  }
): Promise<SellerRow> {
  const q = `
    UPDATE sellers SET
      shop_name = $1,
      shop_slug = $2,
      whatsapp_number = $3,
      bio = $4,
      region = $5,
      city = $6,
      street = $7,
      is_profile_complete = true,
      updated_at = now()
    WHERE id::text = $8
    RETURNING *
  `;
  const values = [
    payload.shop_name,
    payload.shop_slug,
    payload.whatsapp_number ?? null,
    payload.bio ?? null,
    payload.region ?? null,
    payload.city ?? null,
    payload.street ?? null,
    String(sellerId),
  ];
  const res = await query<SellerRow>(q, values);
  return res.rows[0];
}

/* ------------------------
   New admin helper methods
   ------------------------ */

/**
 * Return all sellers (admin use). Order by created_at desc.
 */
async function getAllSellers(): Promise<SellerRow[]> {
  const q = `SELECT * FROM sellers ORDER BY created_at DESC`;
  const res = await query<SellerRow>(q, []);
  return res.rows ?? [];
}

/**
 * Update is_blocked flag and return updated seller
 * Use id::text for the WHERE clause.
 */
async function updateIsBlocked(
  sellerId: string | number,
  isBlocked: boolean
): Promise<SellerRow> {
  const q = `
    UPDATE sellers SET
      is_blocked = $1,
      updated_at = now()
    WHERE id::text = $2
    RETURNING *
  `;
  const res = await query<SellerRow>(q, [isBlocked, String(sellerId)]);
  return res.rows[0];
}

// Export as default object to match imports
export default {
  create,
  findByEmail,
  findByPhone,
  findById,
  completeProfile,
  // admin
  getAllSellers,
  updateIsBlocked,
};
