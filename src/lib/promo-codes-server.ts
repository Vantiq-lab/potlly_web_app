import { createServerFn } from '@tanstack/react-start'
import { getSupabaseServerClient } from './supabase/server'
import { PROMO_CODE_COLUMNS, rowToPromoCode } from './promo-codes'
import type { PromoCode, PromoCodeRow } from './promo-codes'

/**
 * The signed-in chef's promo codes for route loaders, through the
 * `kitchen_promo_codes` view (security invoker, so RLS limits it to the
 * owner's kitchen) with use counts. Includes Potlly partnership codes
 * (`createdBy: 'admin'`), which the chef can see but not change. Mirrors
 * mobile's promo-codes-store `load`. Writes are in promo-codes-client.ts.
 */
export const fetchMyPromoCodes = createServerFn({ method: 'GET' }).handler(
  async (): Promise<PromoCode[]> => {
    const supabase = getSupabaseServerClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return []
    const { data: kitchen, error: kitchenError } = await supabase
      .from('kitchens')
      .select('id')
      .eq('owner_id', auth.user.id)
      .maybeSingle<{ id: string }>()
    if (kitchenError) throw new Error(kitchenError.message)
    if (!kitchen) return []
    const { data, error } = await supabase
      .from('kitchen_promo_codes')
      .select(PROMO_CODE_COLUMNS)
      .eq('kitchen_id', kitchen.id)
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data as unknown as PromoCodeRow[]).map(rowToPromoCode)
  },
)
