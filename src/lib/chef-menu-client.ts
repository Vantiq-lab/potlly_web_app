import { getSupabaseBrowserClient } from './supabase/client'
import { uploadImage } from './image-upload'
import { draftDiscountColumns, draftOptionsColumns } from './chef-menu'
import type { DishDraft } from './chef-menu'
import { centsFromInput } from './format'

/**
 * The chef's menu writes (browser). Mirrors mobile's chef-menu-store
 * (`addDish`, `updateDish`, `deleteDish`, `setAvailable`). RLS lets an owner
 * write only their own kitchen's dishes, and the `dish-photos` bucket only
 * under `<kitchenId>/`. Callers re-run loaders afterwards
 * (`router.invalidate()`), which re-reads with DISH_COLUMNS and refreshes the
 * storefront catalog.
 */

/** Upload a picked photo to the public `dish-photos` bucket; returns its URL. */
export function uploadDishPhoto(
  file: File,
  kitchenId: string,
): Promise<string> {
  return uploadImage('dish-photos', kitchenId, file)
}

/** Copied from mobile's chef-menu-store `draftToRow`. */
function draftToRow(
  draft: DishDraft,
  kitchenId: string,
  imageUrl: string | null,
) {
  return {
    kitchen_id: kitchenId,
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    price: centsFromInput(draft.price) ?? 0,
    category_slug: draft.categorySlug,
    is_available: draft.available,
    image_url: imageUrl,
    ...draftDiscountColumns(draft),
    // Sizes, and with them `price` = the cheapest size.
    ...draftOptionsColumns(draft),
  }
}

/**
 * The photo to save: a newly picked file is uploaded, an existing http(s) URL
 * is kept, and no photo saves as null (mobile's `resolvePhoto`).
 */
async function resolvePhoto(
  draft: DishDraft,
  kitchenId: string,
  photoFile: File | null,
): Promise<string | null> {
  if (photoFile) return uploadDishPhoto(photoFile, kitchenId)
  if (draft.photoUri && /^https?:\/\//i.test(draft.photoUri))
    return draft.photoUri
  return null
}

/** Resolves to the new dish's id. */
export async function addDish(
  kitchenId: string,
  draft: DishDraft,
  photoFile: File | null,
): Promise<string> {
  const imageUrl = await resolvePhoto(draft, kitchenId, photoFile)
  const { data, error } = await getSupabaseBrowserClient()
    .from('dishes')
    .insert(draftToRow(draft, kitchenId, imageUrl))
    .select('id')
    .single<{ id: string }>()
  if (error) throw new Error(error.message)
  return data.id
}

export async function updateDish(
  id: string,
  kitchenId: string,
  draft: DishDraft,
  photoFile: File | null,
) {
  const imageUrl = await resolvePhoto(draft, kitchenId, photoFile)
  const { error } = await getSupabaseBrowserClient()
    .from('dishes')
    .update(draftToRow(draft, kitchenId, imageUrl))
    .eq('id', id)
  if (error) throw new Error(error.message)
}

/** Past orders keep their lines: order_items.dish_id is set null on delete. */
export async function deleteDish(id: string) {
  const { error } = await getSupabaseBrowserClient()
    .from('dishes')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function setDishAvailable(id: string, available: boolean) {
  const { error } = await getSupabaseBrowserClient()
    .from('dishes')
    .update({ is_available: available })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

/** Every dish in the kitchen on or off at once (the Availability page's bulk buttons). */
export async function setAllDishesAvailable(
  kitchenId: string,
  available: boolean,
) {
  const { error } = await getSupabaseBrowserClient()
    .from('dishes')
    .update({ is_available: available })
    .eq('kitchen_id', kitchenId)
  if (error) throw new Error(error.message)
}
