import { getSupabaseBrowserClient } from './supabase/client'
import { draftToRow, promoSaveErrorMessage } from './promo-codes'
import type { PromoDraft } from './promo-codes'

/**
 * The chef's promo code writes (browser). Mirrors mobile's promo-codes-store:
 * plain `promo_codes` table writes, which RLS limits to the owner's own
 * kitchen-made codes (a partnership code silently matches no row). Callers
 * re-run loaders afterwards (`router.invalidate()`) to re-read the use counts.
 */

function fail(error: { message: string }): never {
  throw new Error(promoSaveErrorMessage(error) ?? error.message)
}

export async function createPromoCode(kitchenId: string, draft: PromoDraft) {
  const { error } = await getSupabaseBrowserClient()
    .from('promo_codes')
    .insert({ kitchen_id: kitchenId, ...draftToRow(draft) })
  if (error) fail(error)
}

export async function updatePromoCode(id: string, draft: PromoDraft) {
  const { error } = await getSupabaseBrowserClient()
    .from('promo_codes')
    .update(draftToRow(draft))
    .eq('id', id)
  if (error) fail(error)
}

export async function setPromoCodeActive(id: string, active: boolean) {
  const { error } = await getSupabaseBrowserClient()
    .from('promo_codes')
    .update({ is_active: active })
    .eq('id', id)
  if (error) fail(error)
}

export async function deletePromoCode(id: string) {
  const { error } = await getSupabaseBrowserClient()
    .from('promo_codes')
    .delete()
    .eq('id', id)
  if (error) fail(error)
}
