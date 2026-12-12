import { Link, createFileRoute } from '@tanstack/react-router'
import { toast } from 'sonner'
import {
  CheckCircleIcon,
  CircleIcon,
  ClockIcon,
  CopyIcon,
  GiftIcon,
  RankingIcon,
  ShareNetworkIcon,
  TrophyIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react'
import { PageHeader } from '#/components/ui/PageHeader'
import { Card, CardHeader } from '#/components/ui/Card'
import { Button, ButtonLink, buttonClass } from '#/components/ui/Button'
import { Badge } from '#/components/ui/Badge'
import type { Tone } from '#/components/ui/Badge'
import { Meter, StatCard } from '#/components/ui/StatCard'
import { cx } from '#/lib/cx'
import {
  REFERRAL_RULES,
  SETUP_STEPS,
  buildLadder,
  monthName,
  pointEventLabel,
  rankLine,
  referralShareMessage,
  requirementProgress,
} from '#/lib/kitchen-points'
import type {
  Gates,
  Ladder,
  PointEvent,
  PointsSummary,
  ReferralSummary,
  Reward,
  SetupStepKey,
  SetupSteps,
  TierStatus,
} from '#/lib/kitchen-points'
import { useKitchenPoints } from '#/lib/kitchen-points-client'

export const Route = createFileRoute('/cook/challenge')({
  head: () => ({ meta: [{ title: 'Kitchen Challenge | Potlly' }] }),
  component: Challenge,
})

/** Where each setup step is done on web (SETUP_STEPS carries mobile's paths). */
const SETUP_LINKS: Record<SetupStepKey, string> = {
  cover_photo: '/cook/kitchen/photos',
  story: '/cook/kitchen',
  hours: '/cook/kitchen/hours',
  handover: '/cook/kitchen/delivery',
  etransfer: '/cook/kitchen/payment',
  gallery: '/cook/kitchen/photos',
  menu: '/cook/menu',
  published: '/cook/kitchen/preview',
}

const STATUS: Record<TierStatus, { label: string; tone: Tone }> = {
  issued: { label: 'Issued', tone: 'positive' },
  pending: { label: 'Awaiting approval', tone: 'warning' },
  declined: { label: 'Not approved', tone: 'negative' },
  reached: { label: 'Points reached', tone: 'info' },
  next: { label: 'Next up', tone: 'brand' },
  locked: { label: 'Locked', tone: 'neutral' },
}

/**
 * The Kitchen Challenge (mobile's cook Challenge tab): points, the five Uber
 * vouchers, the setup quest, referrals and recent points. Read-only: the
 * server awards every point through triggers.
 */
function Challenge() {
  const { data: summary, error, loading, reload } = useKitchenPoints()

  return (
    <>
      <PageHeader
        title="Kitchen Challenge"
        description="Earn points for completed orders, fast replies and good reviews. Win up to 5 Uber vouchers."
        actions={
          <ButtonLink
            to="/cook/leaderboard"
            variant="secondary"
            icon={<RankingIcon size={16} />}
          >
            Leaderboard
          </ButtonLink>
        }
      />
      {summary ? (
        <ChallengeBody summary={summary} />
      ) : loading ? (
        <p className="py-16 text-center text-sm text-fg-muted">
          Loading your points...
        </p>
      ) : (
        <Card className="p-8 text-center">
          <p className="font-medium text-fg">Couldn't load your points</p>
          <p className="mt-1 text-sm text-fg-muted">
            {error ?? 'Check your connection and try again.'}
          </p>
          <Button className="mt-4" onClick={reload}>
            Try again
          </Button>
        </Card>
      )}
    </>
  )
}

function ChallengeBody({ summary }: { summary: PointsSummary }) {
  const ladder = buildLadder(summary.lifetime, summary.rewards)
  const month = monthName(summary.seasonStart)

  return (
    <div className="flex flex-col gap-8">
      <RewardNotice rewards={summary.rewards} />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          icon={<GiftIcon size={20} weight="fill" className="text-brand" />}
          label="Lifetime points"
          value={summary.lifetime.toLocaleString('en-CA')}
          caption={`+${summary.season.toLocaleString('en-CA')} in ${month}`}
        />
        <StatCard
          icon={<RankingIcon size={20} weight="fill" className="text-info" />}
          label={`${month} ranking`}
          value={
            summary.standing.city.rank !== null && summary.standing.cityName
              ? `#${summary.standing.city.rank}`
              : summary.standing.canada.rank !== null
                ? `#${summary.standing.canada.rank}`
                : '-'
          }
          caption={rankLine(summary.standing)}
        />
        <StatCard
          icon={<TrophyIcon size={20} weight="fill" className="text-accent" />}
          label="Next voucher"
          value={ladder.next ? `Voucher ${ladder.next.tier}` : 'All five'}
          caption={
            ladder.next
              ? ladder.pointsToGo > 0
                ? `${ladder.pointsToGo.toLocaleString('en-CA')} points to go`
                : 'Points done. Finish the requirements below.'
              : 'Every voucher reached'
          }
          visual={
            <Meter
              label="Progress to the next voucher"
              value={ladder.progress}
              tone="info"
            />
          }
        />
      </div>

      <VoucherGates ladder={ladder} gates={summary.gates} />
      <VoucherLadder
        lifetime={summary.lifetime}
        ladder={ladder}
        rewards={summary.rewards}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <SetupQuest setup={summary.setup} />
        <ReferralCard referral={summary.referral} />
      </div>

      <RecentPoints events={summary.recent} />
    </div>
  )
}

function RewardNotice({ rewards }: { rewards: readonly Reward[] }) {
  const pending = rewards.filter((r) => r.status === 'pending')
  const latest = pending.at(-1)
  if (!latest) return null
  return (
    <div className="flex items-start gap-3 rounded-card border border-accent bg-surface-raised p-4">
      <ClockIcon size={22} className="mt-0.5 shrink-0 text-accent" />
      <div>
        <p className="font-semibold text-fg">Voucher {latest.tier} unlocked</p>
        <p className="text-sm text-fg-muted">
          We're checking your orders and will notify you when it's ready.
        </p>
      </div>
    </div>
  )
}

/** What still stands between the kitchen and its next voucher. */
function VoucherGates({ ladder, gates }: { ladder: Ladder; gates: Gates }) {
  const next = ladder.next
  if (!next) return null
  return (
    <Card className="p-5">
      <CardHeader
        icon={<TrophyIcon size={18} className="text-fg-muted" />}
        title={`To unlock voucher ${next.tier}`}
      />
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        <GateRow
          done={ladder.pointsToGo === 0}
          label={`${next.points.toLocaleString('en-CA')} lifetime points`}
          value={
            ladder.pointsToGo === 0
              ? 'Done'
              : `${ladder.pointsToGo.toLocaleString('en-CA')} to go`
          }
        />
        {next.requirements.map((req) => {
          const p = requirementProgress(req, gates)
          return (
            <GateRow
              key={req.label}
              done={p.done}
              label={req.label}
              value={p.value}
            />
          )
        })}
      </ul>
      <p className="mt-3 text-xs text-fg-muted">
        Points alone never unlock a voucher: every requirement has to be met.
      </p>
    </Card>
  )
}

function GateRow({
  done,
  label,
  value,
}: {
  done: boolean
  label: string
  value: string
}) {
  return (
    <li className="flex items-center gap-3 rounded-tile border border-line bg-surface px-3 py-2.5 text-sm">
      {done ? (
        <CheckCircleIcon
          size={18}
          weight="fill"
          className="shrink-0 text-positive"
        />
      ) : (
        <CircleIcon size={18} className="shrink-0 text-fg-subtle" />
      )}
      <span className={cx('flex-1', done ? 'text-fg-muted' : 'text-fg')}>
        {label}
      </span>
      <span className="text-xs font-medium text-fg-muted tabular-nums">
        {value}
      </span>
    </li>
  )
}

/** The five Uber vouchers. */
function VoucherLadder({
  lifetime,
  ladder,
  rewards,
}: {
  lifetime: number
  ladder: Ladder
  rewards: readonly Reward[]
}) {
  return (
    <section>
      <h2 className="mb-4 font-display text-lg font-semibold tracking-tight text-fg">
        Uber vouchers
      </h2>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {ladder.tiers.map((tier) => {
          const status = STATUS[tier.status]
          const voucherUrl =
            tier.status === 'issued'
              ? rewards.find((r) => r.tier === tier.tier)?.voucherUrl
              : null
          return (
            <Card
              key={tier.tier}
              className={cx(
                'flex flex-col gap-3 p-4',
                tier.status === 'locked' && 'border-dashed',
                tier.status === 'next' && 'border-brand',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-fg">Voucher {tier.tier}</h3>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <p className="font-display text-2xl font-semibold text-fg tabular-nums">
                {tier.points.toLocaleString('en-CA')}
                <span className="ml-1 text-sm font-normal text-fg-muted">
                  pts
                </span>
              </p>
              <ul className="flex flex-col gap-1 text-xs text-fg-muted">
                {tier.requirements.map((r) => (
                  <li key={r.label}>{r.label}</li>
                ))}
              </ul>
              {tier.status === 'next' ? (
                <Meter
                  size="sm"
                  label={`${lifetime} of ${tier.points} points`}
                  value={ladder.progress}
                />
              ) : null}
              {tier.status === 'reached' ? (
                <p className="text-xs text-fg-muted">
                  Points done. Finish the other requirements to unlock it.
                </p>
              ) : null}
              {tier.status === 'pending' ? (
                <p className="text-xs text-fg-muted">
                  Unlocked. We're checking your orders and will notify you.
                </p>
              ) : null}
              {tier.status === 'declined' ? (
                <p className="text-xs text-fg-muted">
                  This one wasn't approved. Contact support if you think that's
                  a mistake.
                </p>
              ) : null}
              {voucherUrl ? (
                <a
                  href={voucherUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={cx(buttonClass('primary', 'sm'), 'mt-auto')}
                >
                  <GiftIcon size={14} weight="fill" />
                  Open voucher
                </a>
              ) : null}
            </Card>
          )
        })}
      </div>
    </section>
  )
}

function SetupQuest({ setup }: { setup: SetupSteps }) {
  const done = SETUP_STEPS.filter((s) => setup[s.key]).length
  const total = SETUP_STEPS.length
  return (
    <Card className="p-5">
      <CardHeader
        icon={<CheckCircleIcon size={18} className="text-fg-muted" />}
        title="Setup quest"
        action={
          <span className="text-xs text-fg-muted tabular-nums">
            {done} of {total} done
          </span>
        }
      />
      {done === total ? (
        <p className="mt-3 text-sm text-fg-muted">
          Your kitchen is fully set up. Nice work.
        </p>
      ) : (
        <>
          <div className="mt-3">
            <Meter
              size="sm"
              label="Setup steps done"
              value={done / total}
              tone="positive"
            />
          </div>
          <ul className="mt-3 divide-y divide-line">
            {SETUP_STEPS.map((step) => {
              const ok = setup[step.key]
              return (
                <li key={step.key}>
                  <Link
                    to={SETUP_LINKS[step.key]}
                    className="-mx-2 flex items-center gap-3 rounded-control px-2 py-2.5 hover:bg-surface-hover"
                  >
                    {ok ? (
                      <CheckCircleIcon
                        size={18}
                        weight="fill"
                        className="shrink-0 text-positive"
                      />
                    ) : (
                      <CircleIcon
                        size={18}
                        className="shrink-0 text-fg-subtle"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span
                        className={cx(
                          'block text-sm',
                          ok ? 'text-fg-muted line-through' : 'text-fg',
                        )}
                      >
                        {step.label}
                      </span>
                      {ok ? null : (
                        <span className="block text-xs text-fg-muted">
                          {step.hint}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Card>
  )
}

function ReferralCard({ referral }: { referral: ReferralSummary }) {
  const signedUp = referral.signedUpCustomers + referral.signedUpChefs
  const active = referral.activeCustomers + referral.activeChefs

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(referral.code)
      toast.success('Code copied')
    } catch {
      toast.error("Couldn't copy the code")
    }
  }

  async function onShare() {
    const text = referralShareMessage(referral.code)
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'Join me on Potlly', text })
      } else {
        await navigator.clipboard.writeText(text)
        toast.success('Invite copied. Paste it into a message.')
      }
    } catch (err) {
      // Closing the share sheet is not an error.
      if (err instanceof DOMException && err.name === 'AbortError') return
      toast.error("Couldn't share the invite")
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <CardHeader
        icon={<UsersThreeIcon size={18} className="text-fg-muted" />}
        title="Invite cooks and customers"
      />
      {referral.code ? (
        <div className="flex items-center gap-2 rounded-tile border border-dashed border-line-strong px-3 py-2.5">
          <code className="flex-1 font-display text-lg font-semibold tracking-wider text-fg">
            {referral.code}
          </code>
          <Button
            size="sm"
            variant="secondary"
            icon={<CopyIcon size={14} />}
            onClick={() => void onCopy()}
          >
            Copy
          </Button>
          <Button
            size="sm"
            icon={<ShareNetworkIcon size={14} />}
            onClick={() => void onShare()}
          >
            Share
          </Button>
        </div>
      ) : null}
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          { label: 'Signed up', value: String(signedUp) },
          { label: 'Active', value: String(active) },
          {
            label: 'Pts this month',
            value: `${referral.seasonPoints}/${referral.cap}`,
          },
        ].map((s) => (
          <div key={s.label} className="rounded-tile bg-surface px-2 py-2.5">
            <dd className="font-display text-lg font-semibold text-fg tabular-nums">
              {s.value}
            </dd>
            <dt className="text-xs text-fg-muted">{s.label}</dt>
          </div>
        ))}
      </dl>
      <Meter
        size="sm"
        label="Referral points this month, toward the cap"
        value={referral.cap > 0 ? referral.seasonPoints / referral.cap : 0}
      />
      <ul className="flex flex-col gap-1.5 text-sm">
        {REFERRAL_RULES.map((rule) => (
          <li
            key={`${rule.label}-${rule.points}`}
            className="flex items-baseline gap-3"
          >
            <span className="w-10 font-semibold text-brand tabular-nums">
              +{rule.points}
            </span>
            <span className="text-fg-muted">
              {rule.label}: {rule.when.toLowerCase()}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-fg-muted">
        Up to {referral.cap} referral points a month.
      </p>
    </Card>
  )
}

function RecentPoints({ events }: { events: PointEvent[] }) {
  return (
    <Card className="p-5">
      <CardHeader
        title="Recent points"
        action={
          <Link
            to="/cook/leaderboard"
            className="text-sm font-medium text-brand"
          >
            See standings
          </Link>
        }
      />
      {events.length === 0 ? (
        <p className="mt-3 text-sm text-fg-muted">
          No points yet. Finish your setup and complete orders to start earning.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {events.map((e) => (
            <li
              key={e.id}
              className={cx(
                'flex items-center gap-3 py-3 text-sm',
                e.voided && 'opacity-50',
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-fg">{pointEventLabel(e.kind)}</span>
                <span className="block text-xs text-fg-subtle">
                  {formatEventDate(e.createdAt)}
                  {e.voided
                    ? ', voided'
                    : e.points === 0
                      ? ', monthly cap reached'
                      : ''}
                </span>
              </span>
              <span
                className={cx(
                  'w-14 text-right font-semibold tabular-nums',
                  e.points > 0
                    ? 'text-positive'
                    : e.points < 0
                      ? 'text-negative'
                      : 'text-fg-muted',
                )}
              >
                {e.points > 0 ? '+' : ''}
                {e.points}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function formatEventDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })
}
