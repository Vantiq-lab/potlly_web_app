import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import {
  CheckCircleIcon,
  CircleIcon,
  EyeSlashIcon,
  QuestionIcon,
  WarningCircleIcon,
  WarningIcon,
  XCircleIcon,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { Card } from '#/components/ui/Card'
import { Button } from '#/components/ui/Button'
import { cx } from '#/lib/cx'
import {
  buildAccountSections,
  formatCheckedAt,
  sectionTone,
  summarizeAccount,
} from '#/lib/account-status'
import type {
  AccountCheck,
  AccountSection,
  AccountStanding,
  CheckTone,
} from '#/lib/account-status'
import { fetchAccountSnapshot } from '#/lib/profile-server'

export const Route = createFileRoute('/cook/settings/status')({
  loader: () => fetchAccountSnapshot(),
  component: Status,
})

/** Web pages for the mobile paths account-status.ts links to. */
const WEB_PATHS: Record<string, string> = {
  '/cook/kitchen/public': '/cook/kitchen/preview',
  '/cook/kitchen/edit': '/cook/kitchen',
  '/cook/menu/dishes': '/cook/menu',
  '/cook/reviews/all': '/cook/reviews',
}

const TONE: Record<CheckTone, { icon: Icon; className: string }> = {
  ok: { icon: CheckCircleIcon, className: 'text-positive' },
  warn: { icon: WarningCircleIcon, className: 'text-warning' },
  error: { icon: XCircleIcon, className: 'text-negative' },
  unknown: { icon: CircleIcon, className: 'text-fg-subtle' },
}

const STANDING: Record<AccountStanding, { icon: Icon; className: string }> = {
  live: { icon: CheckCircleIcon, className: 'text-positive' },
  attention: { icon: WarningCircleIcon, className: 'text-warning' },
  hidden: { icon: EyeSlashIcon, className: 'text-fg-muted' },
  blocked: { icon: WarningIcon, className: 'text-negative' },
  unknown: { icon: QuestionIcon, className: 'text-fg-subtle' },
}

/**
 * The account health check (mobile's cook/settings/account-status), read fresh
 * from Supabase each time the page opens. account-status.ts (copied from
 * mobile) turns the snapshot into the sections and the headline.
 */
function Status() {
  const snapshot = Route.useLoaderData()
  const router = useRouter()
  const [checking, setChecking] = useState(false)
  const sections = buildAccountSections(snapshot)
  const summary = summarizeAccount(sections, snapshot.kitchen)
  const standing = STANDING[summary.standing]

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex items-start gap-3 p-5">
        <standing.icon
          size={28}
          weight="fill"
          className={cx('shrink-0', standing.className)}
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold tracking-tight text-fg">
            {summary.headline}
          </h2>
          <p className="mt-0.5 text-sm text-fg-muted">{summary.detail}</p>
          <p className="mt-1 text-xs text-fg-subtle">
            {formatCheckedAt(snapshot.checkedAt)}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          disabled={checking}
          onClick={async () => {
            setChecking(true)
            await router.invalidate()
            setChecking(false)
          }}
        >
          {checking ? 'Checking...' : 'Check again'}
        </Button>
      </Card>

      {sections.map((section) => (
        <CheckSection key={section.key} section={section} />
      ))}

      <p className="text-xs text-fg-muted">
        Every line above is read from your account each time this page opens.
      </p>
    </div>
  )
}

function CheckSection({ section }: { section: AccountSection }) {
  const tone = TONE[sectionTone(section)]
  return (
    <Card className="divide-y divide-line">
      <h3 className="flex items-center gap-2 px-5 py-3 text-xs font-semibold tracking-wide text-fg-muted uppercase">
        {section.title}
        <tone.icon size={14} weight="fill" className={tone.className} />
      </h3>
      {section.checks.map((check) => (
        <CheckRow key={check.key} check={check} />
      ))}
    </Card>
  )
}

function CheckRow({ check }: { check: AccountCheck }) {
  const tone = TONE[check.tone]
  const needsAction = check.tone === 'warn' || check.tone === 'error'
  const body = (
    <>
      <tone.icon
        size={18}
        weight={check.tone === 'unknown' ? 'regular' : 'fill'}
        className={cx('mt-0.5 shrink-0', tone.className)}
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-fg">
          {check.label}
          {check.required ? (
            <span className="ml-2 text-xs font-normal text-fg-subtle">
              Required
            </span>
          ) : null}
        </span>
        <span className="block text-[13px] text-fg-muted">{check.detail}</span>
      </span>
      {check.href && needsAction ? (
        <span className="text-sm font-medium text-brand">Fix</span>
      ) : null}
    </>
  )
  if (!check.href) {
    return <div className="flex items-start gap-3 px-5 py-3.5">{body}</div>
  }
  return (
    <Link
      to={WEB_PATHS[check.href] ?? check.href}
      className="flex items-start gap-3 px-5 py-3.5 hover:bg-surface-hover"
    >
      {body}
    </Link>
  )
}
