import { cx } from '#/lib/cx'
import markUrl from '#/assets/images/logo/mark.png'

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 text-fg', className)}>
      <img
        src={markUrl}
        alt=""
        width={32}
        height={32}
        className="size-8 rounded-lg"
      />
      <span className="font-display text-[19px] font-semibold tracking-tight">
        Potlly
      </span>
    </span>
  )
}
