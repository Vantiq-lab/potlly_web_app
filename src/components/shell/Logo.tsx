import { CookingPotIcon } from '@phosphor-icons/react'
import { cx } from '#/lib/cx'

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 text-fg', className)}>
      <span className="flex size-7 items-center justify-center rounded-lg bg-brand text-on-brand">
        <CookingPotIcon size={17} weight="fill" />
      </span>
      <span className="font-display text-[19px] font-semibold tracking-tight">
        potlly
      </span>
    </span>
  )
}
