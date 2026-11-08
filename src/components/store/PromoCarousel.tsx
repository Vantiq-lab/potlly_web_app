import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { PauseIcon, PlayIcon } from '@phosphor-icons/react'
import { FoodThumb, toneFor } from '../domain'
import { cx } from '#/lib/cx'

export type PromoSlide = {
  id: string
  tone: 'promo' | 'brand' | 'neutral'
  eyebrow: string
  title: string
  body?: string
  /** Small facts row under the body (rating, area...). */
  meta?: ReactNode
  /** Usually a `ButtonLink`. */
  cta: ReactNode
  /** Optional photo panel filling the right half, shown from `sm` up. */
  visual?: ReactNode
}

const TONES: Record<PromoSlide['tone'], string> = {
  promo: 'bg-promo text-white',
  brand: 'bg-brand text-on-brand',
  neutral: 'border border-line bg-surface-raised text-fg',
}

/** Gradient that fades the photo panel into the slide background. */
const FADES: Record<PromoSlide['tone'], string> = {
  promo: 'from-promo',
  brand: 'from-brand',
  neutral: 'from-surface-raised',
}

const INTERVAL_MS = 5000
/** Wait this long after a touch before auto-advance resumes. */
const RESUME_MS = 8000

/** Auto-advancing, swipeable promo carousel (scroll-snap based). */
export function PromoCarousel({ slides }: { slides: PromoSlide[] }) {
  const scroller = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [userPaused, setUserPaused] = useState(false)
  const [hoverPaused, setHoverPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  )
  const count = slides.length

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = () => setReducedMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => () => clearTimeout(resumeTimer.current), [])

  const goTo = useCallback((index: number) => {
    const el = scroller.current
    const slide = el?.children[index] as HTMLElement | undefined
    if (!el || !slide) return
    el.scrollTo({ left: slide.offsetLeft, behavior: 'smooth' })
  }, [])

  const autoplay = count > 1 && !userPaused && !hoverPaused && !reducedMotion

  useEffect(() => {
    if (!autoplay) return
    const id = setInterval(() => goTo((active + 1) % count), INTERVAL_MS)
    return () => clearInterval(id)
  }, [autoplay, active, count, goTo])

  function onScroll() {
    const el = scroller.current
    if (!el) return
    let best = 0
    let bestDist = Infinity
    Array.from(el.children).forEach((child, i) => {
      const dist = Math.abs((child as HTMLElement).offsetLeft - el.scrollLeft)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    setActive(best)
  }

  /** Touch or keyboard use pauses autoplay briefly, then lets it resume. */
  function pauseTemporarily() {
    setHoverPaused(true)
    clearTimeout(resumeTimer.current)
    resumeTimer.current = setTimeout(() => setHoverPaused(false), RESUME_MS)
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Promotions"
      className="relative"
      onMouseEnter={() => {
        clearTimeout(resumeTimer.current)
        setHoverPaused(true)
      }}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setHoverPaused(true)}
      onBlurCapture={() => setHoverPaused(false)}
    >
      <div
        ref={scroller}
        onScroll={onScroll}
        onTouchStart={pauseTemporarily}
        aria-live={autoplay ? 'off' : 'polite'}
        className="relative flex snap-x snap-mandatory gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s, i) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            className={cx(
              'relative flex w-[88%] shrink-0 snap-start items-center overflow-hidden rounded-[1.25rem] px-5 pt-5 pb-9 sm:min-h-60 sm:w-full sm:px-10 sm:py-8 lg:min-h-72',
              TONES[s.tone],
            )}
          >
            <div
              className={cx(
                'relative z-10 flex flex-col items-start',
                !!s.visual && 'sm:max-w-[48%]',
              )}
            >
              <p
                className={cx(
                  'text-sm font-medium',
                  s.tone === 'promo'
                    ? 'text-accent'
                    : s.tone === 'brand'
                      ? 'text-white/80'
                      : 'text-brand',
                )}
              >
                {s.eyebrow}
              </p>
              <h2 className="mt-1.5 line-clamp-2 font-display text-2xl leading-tight font-semibold tracking-tight sm:text-3xl lg:text-4xl">
                {s.title}
              </h2>
              {s.body ? (
                <p
                  className={cx(
                    'mt-2 line-clamp-2 max-w-md text-sm sm:text-base',
                    s.tone === 'neutral' ? 'text-fg-muted' : 'text-white/75',
                  )}
                >
                  {s.body}
                </p>
              ) : null}
              {s.meta ? (
                <div className="mt-3 flex items-center gap-4 text-sm text-white/75">
                  {s.meta}
                </div>
              ) : null}
              <div className="mt-4">{s.cta}</div>
            </div>
            {s.visual ? (
              <div className="absolute inset-y-0 right-0 hidden w-[52%] sm:block">
                {s.visual}
                <div
                  aria-hidden
                  className={cx(
                    'absolute inset-y-0 left-0 w-1/3 bg-linear-to-r to-transparent',
                    FADES[s.tone],
                  )}
                />
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {count > 1 ? (
        <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/35 px-2.5 py-1.5 backdrop-blur-sm">
          <div className="flex items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === active}
                onClick={() => {
                  pauseTemporarily()
                  goTo(i)
                }}
                className={cx(
                  'h-1.5 rounded-full transition-all duration-300',
                  i === active ? 'w-5 bg-white' : 'w-1.5 bg-white/50',
                )}
              />
            ))}
          </div>
          {!reducedMotion ? (
            <button
              type="button"
              aria-label={userPaused ? 'Play promotions' : 'Pause promotions'}
              onClick={() => setUserPaused((p) => !p)}
              className="flex size-5 items-center justify-center rounded-full text-white/80 transition-colors hover:text-white"
            >
              {userPaused ? (
                <PlayIcon size={14} weight="fill" />
              ) : (
                <PauseIcon size={14} weight="fill" />
              )}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

/** Edge-to-edge photo strip for a slide's visual panel (fills its parent). */
export function PromoCollage({
  items,
}: {
  items: { id: string; label: string; src?: string }[]
}) {
  return (
    <div className="grid h-full grid-cols-3 gap-1">
      {items.slice(0, 3).map((item) => (
        <FoodThumb
          key={item.id}
          label={item.label}
          src={item.src}
          tone={toneFor(item.id)}
          className="h-full w-full rounded-none"
        />
      ))}
    </div>
  )
}
