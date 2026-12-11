import { getSupabaseBrowserClient } from './supabase/client'

/**
 * Shared image upload to a public Supabase Storage bucket (browser). Objects
 * are keyed `<folder>/<timestamp>-<rand>.<ext>`; storage RLS only lets a chef
 * write under a folder named for a kitchen they own. Mirrors mobile's
 * image-upload.ts. Per-feature wrappers: uploadKitchenPhoto (kitchen-client.ts)
 * and uploadDishPhoto (chef-menu-client.ts).
 */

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

/** Upload a picked file and return its public URL. */
export async function uploadImage(
  bucket: string,
  folder: string,
  file: File,
): Promise<string> {
  const supabase = getSupabaseBrowserClient()
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionFor(file)}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type || 'image/jpeg',
    upsert: false,
  })
  if (error) throw new Error(error.message)
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}
