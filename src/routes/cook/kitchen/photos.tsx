import { useRef, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  CameraIcon,
  CircleNotchIcon,
  PlusIcon,
  XIcon,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Card } from '#/components/ui/Card'
import {
  SaveBar,
  useKitchenSave,
  useMyKitchen,
} from '#/components/cook/KitchenForm'
import {
  MAX_GALLERY_PHOTOS,
  updateKitchen,
  uploadKitchenPhoto,
} from '#/lib/kitchen-client'
import type { Kitchen } from '#/lib/catalog'

export const Route = createFileRoute('/cook/kitchen/photos')({
  component: Photos,
})

function Photos() {
  const kitchen = useMyKitchen()
  if (!kitchen) return null
  return <PhotosForm key={kitchen.id} kitchen={kitchen} />
}

/** Mirrors mobile cook/kitchen/photos.tsx: a cover plus up to 6 gallery photos. */
function PhotosForm({ kitchen }: { kitchen: Kitchen }) {
  const [cover, setCover] = useState<string | undefined>(kitchen.imageUrl)
  const [gallery, setGallery] = useState<string[]>(kitchen.galleryUrls)
  const [uploading, setUploading] = useState(false)
  const coverInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)
  const { saving, error, save } = useKitchenSave()

  const dirty =
    cover !== kitchen.imageUrl ||
    gallery.length !== kitchen.galleryUrls.length ||
    gallery.some((url, i) => url !== kitchen.galleryUrls[i])
  const gallerySlots = MAX_GALLERY_PHOTOS - gallery.length

  async function onPickCover(files: FileList | null) {
    const file = files?.[0]
    if (!file || uploading) return
    setUploading(true)
    try {
      setCover(await uploadKitchenPhoto(file, kitchen.id))
    } catch {
      toast.error('Could not upload that photo')
    } finally {
      setUploading(false)
    }
  }

  async function onAddGallery(files: FileList | null) {
    const picked = Array.from(files ?? []).slice(0, gallerySlots)
    if (picked.length === 0 || uploading) return
    setUploading(true)
    try {
      const urls = await Promise.all(
        picked.map((f) => uploadKitchenPhoto(f, kitchen.id)),
      )
      setGallery((current) =>
        [...current, ...urls].slice(0, MAX_GALLERY_PHOTOS),
      )
    } catch {
      toast.error('Some photos could not be uploaded')
    } finally {
      setUploading(false)
    }
  }

  function onSave() {
    if (!dirty || uploading) return
    void save(
      () =>
        updateKitchen(kitchen.id, {
          imageUrl: cover ?? '',
          galleryUrls: gallery,
        }),
      'Photos saved',
    )
  }

  return (
    <Card className="flex flex-col gap-5 p-5">
      <div>
        <p className="text-sm text-fg-muted">
          Your cover photo is the first thing customers see. Kitchens with a
          cover photo can be featured as Kitchen of the week.
        </p>
        <p className="mt-1 text-[13px] text-fg-subtle">
          Only photos of your food and kitchen: no people, personal information
          or offensive content. We remove photos that don't follow our
          guidelines.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-[13px] font-medium text-fg">Cover photo</h2>
        <button
          type="button"
          onClick={() => coverInput.current?.click()}
          disabled={uploading}
          className="group relative flex aspect-3/2 w-full max-w-md items-center justify-center overflow-hidden rounded-tile border border-dashed border-line-strong bg-surface-sunken text-sm text-fg-muted hover:border-brand hover:text-fg disabled:cursor-wait"
        >
          {cover ? (
            <img
              src={cover}
              alt="Kitchen cover"
              className="absolute inset-0 size-full object-cover"
            />
          ) : null}
          <span
            className={
              cover
                ? 'relative flex items-center gap-2 rounded-control bg-black/55 px-3 py-1.5 text-white'
                : 'relative flex items-center gap-2'
            }
          >
            <CameraIcon size={18} />
            {cover ? 'Change cover photo' : 'Add cover photo'}
          </span>
        </button>
        <input
          ref={coverInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void onPickCover(e.target.files)
            e.target.value = ''
          }}
        />
        {cover ? (
          <button
            type="button"
            onClick={() => setCover(undefined)}
            className="self-start text-[13px] font-medium text-negative hover:underline"
          >
            Remove cover photo
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-medium text-fg">Gallery</h2>
          <span className="text-[13px] text-fg-muted">
            {gallery.length}/{MAX_GALLERY_PHOTOS}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {gallery.map((url) => (
            <div
              key={url}
              className="relative aspect-4/3 overflow-hidden rounded-tile bg-surface-sunken"
            >
              <img src={url} alt="" className="size-full object-cover" />
              <button
                type="button"
                aria-label="Remove photo"
                title="Remove photo"
                onClick={() =>
                  setGallery((current) => current.filter((u) => u !== url))
                }
                className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-surface-raised text-fg shadow-sm hover:text-negative"
              >
                <XIcon size={14} />
              </button>
            </div>
          ))}
          {gallerySlots > 0 ? (
            <button
              type="button"
              onClick={() => galleryInput.current?.click()}
              disabled={uploading}
              className="flex aspect-4/3 flex-col items-center justify-center gap-1.5 rounded-tile border border-dashed border-line-strong text-sm text-fg-muted hover:border-brand hover:text-fg disabled:cursor-wait"
            >
              <PlusIcon size={20} />
              Add photos
            </button>
          ) : null}
        </div>
        <input
          ref={galleryInput}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void onAddGallery(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {uploading ? (
        <p className="flex items-center gap-2 text-sm text-fg-muted">
          <CircleNotchIcon size={16} className="animate-spin" />
          Uploading...
        </p>
      ) : null}

      <SaveBar
        saving={saving}
        error={error}
        disabled={!dirty || uploading}
        onSave={onSave}
        label="Save photos"
      />
    </Card>
  )
}
