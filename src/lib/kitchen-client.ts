import { getSupabaseBrowserClient } from './supabase/client'
import type { KitchenEdit } from './catalog'

/**
 * The chef's own kitchen writes (browser). Mirrors mobile's chef-menu-store
 * (`updateKitchen`, `updatePrivate`) and kitchen-photos.ts. RLS lets an owner
 * update their own `kitchens` row and `kitchen_private` row, and write photos
 * under `kitchen-photos/<kitchenId>/`. Callers re-run loaders afterwards
 * (`router.invalidate()`), which re-reads the row with KITCHEN_COLUMNS.
 */

/** `kitchen_private`: owner-only details copied onto an order when it's accepted. */
export interface KitchenPrivate {
  pickupAddress: string
  etransferEmail: string
}

/** Max photos in the gallery (the cover is separate). Same as mobile. */
export const MAX_GALLERY_PHOTOS = 6

/** Copied from mobile's chef-menu-store `kitchenEditToRow`. */
function kitchenEditToRow(edit: KitchenEdit): Record<string, unknown> {
  const row: Record<string, unknown> = {}
  if (edit.name !== undefined) row.name = edit.name.trim()
  if (edit.tagline !== undefined) row.tagline = edit.tagline.trim() || null
  if (edit.about !== undefined) row.about = edit.about.trim() || null
  if (edit.area !== undefined) row.area = edit.area.trim() || null
  if (edit.deliveryFee !== undefined)
    row.delivery_fee = Math.max(0, Math.round(edit.deliveryFee))
  if (edit.deliveryFeeMax !== undefined) {
    row.delivery_fee_max =
      edit.deliveryFeeMax === null
        ? null
        : Math.max(0, Math.round(edit.deliveryFeeMax))
  }
  if (edit.deliveryAreas !== undefined) row.delivery_areas = edit.deliveryAreas
  if (edit.deliveryEta !== undefined)
    row.delivery_eta = edit.deliveryEta.trim() || null
  if (edit.phoneE164 !== undefined)
    row.phone_e164 = edit.phoneE164.trim() || null
  if (edit.imageUrl !== undefined) row.image_url = edit.imageUrl || null
  if (edit.galleryUrls !== undefined) row.gallery_urls = edit.galleryUrls
  if (edit.isPublished !== undefined) row.is_published = edit.isPublished
  if (edit.operatingHours !== undefined)
    row.operating_hours = edit.operatingHours
  if (edit.offersDelivery !== undefined)
    row.offers_delivery = edit.offersDelivery
  if (edit.offersPickup !== undefined) row.offers_pickup = edit.offersPickup
  if (edit.pickupArea !== undefined)
    row.pickup_area = edit.pickupArea.trim() || null
  if (edit.acceptsAsap !== undefined) row.accepts_asap = edit.acceptsAsap
  if (edit.acceptsPreorders !== undefined)
    row.accepts_preorders = edit.acceptsPreorders
  if (edit.preorderMinNoticeHours !== undefined) {
    row.preorder_min_notice_hours = Math.round(edit.preorderMinNoticeHours)
  }
  if (edit.preorderMaxDaysAhead !== undefined) {
    row.preorder_max_days_ahead = Math.round(edit.preorderMaxDaysAhead)
  }
  if (edit.timezone !== undefined) row.timezone = edit.timezone
  return row
}

export async function updateKitchen(kitchenId: string, edit: KitchenEdit) {
  const { error } = await getSupabaseBrowserClient()
    .from('kitchens')
    .update(kitchenEditToRow(edit))
    .eq('id', kitchenId)
  if (error) throw new Error(error.message)
}

export async function updateKitchenPrivate(
  kitchenId: string,
  { pickupAddress, etransferEmail }: KitchenPrivate,
) {
  const { error } = await getSupabaseBrowserClient()
    .from('kitchen_private')
    .upsert({
      kitchen_id: kitchenId,
      pickup_address: pickupAddress.trim() || null,
      etransfer_email: etransferEmail.trim() || null,
    })
  if (error) throw new Error(error.message)
}

function extensionFor(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase()
  if (fromName && /^[a-z0-9]{2,5}$/.test(fromName)) return fromName
  switch (file.type) {
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    case 'image/heic':
      return 'heic'
    default:
      return 'jpg'
  }
}

/**
 * Upload a picked image to the public `kitchen-photos` bucket and return its
 * public URL. Keyed `<kitchenId>/<timestamp>-<rand>.<ext>` like mobile's
 * image-upload.ts. The URL only goes live once the kitchen row is saved.
 */
export async function uploadKitchenPhoto(
  file: File,
  kitchenId: string,
): Promise<string> {
  const supabase = getSupabaseBrowserClient()
  const path = `${kitchenId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionFor(file)}`
  const { error } = await supabase.storage
    .from('kitchen-photos')
    .upload(path, file, {
      contentType: file.type || 'image/jpeg',
      upsert: false,
    })
  if (error) throw new Error(error.message)
  return supabase.storage.from('kitchen-photos').getPublicUrl(path).data
    .publicUrl
}
