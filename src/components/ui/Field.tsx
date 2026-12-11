import { useId, useState } from 'react'
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { cx } from '#/lib/cx'

export const controlClass =
  'w-full rounded-control border border-line bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle transition-colors duration-200 hover:border-line-strong focus:border-brand focus:outline-none'

/**
 * Label above, control, then hint or error below. A required control gets a
 * red asterisk after its label (screen readers already announce "required"
 * from the input). Mark optional fields "(optional)" in the label instead.
 */
function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-fg">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-negative">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-negative">{error}</p>
      ) : hint ? (
        <p className="text-xs text-fg-muted">{hint}</p>
      ) : null}
    </div>
  )
}

type Common = { label: string; hint?: ReactNode; error?: string }

export function TextField({
  label,
  hint,
  error,
  className,
  ...rest
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
    >
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        className={cx(controlClass, 'h-10', className)}
        {...rest}
      />
    </FieldShell>
  )
}

/**
 * Password input with a show/hide toggle. The toggle only switches the input's
 * type; the value never leaves the field.
 */
export function PasswordField({
  label,
  hint,
  error,
  className,
  ...rest
}: Common & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
    >
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={cx(controlClass, 'h-10 pr-10', className)}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          aria-controls={id}
          title={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-control text-fg-muted transition-colors duration-200 hover:text-fg focus-visible:text-fg focus-visible:outline-none"
        >
          {visible ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
        </button>
      </div>
    </FieldShell>
  )
}

export function TextArea({
  label,
  hint,
  error,
  className,
  ...rest
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
    >
      <textarea
        id={id}
        rows={4}
        className={cx(controlClass, 'py-2.5 leading-relaxed', className)}
        {...rest}
      />
    </FieldShell>
  )
}

export function SelectField({
  label,
  hint,
  error,
  className,
  children,
  ...rest
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={rest.required}
    >
      <select id={id} className={cx(controlClass, 'h-10', className)} {...rest}>
        {children}
      </select>
    </FieldShell>
  )
}

/** On/off switch with a label and optional description. */
export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: ReactNode
  checked: boolean
  onChange: (next: boolean) => void
}) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          {label}
        </label>
        {description ? (
          <p className="mt-0.5 text-[13px] text-fg-muted">{description}</p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-brand' : 'bg-line-strong',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-300 ease-out-soft',
            checked && 'translate-x-4',
          )}
        />
      </button>
    </div>
  )
}

/** Pill-style single choice, e.g. Delivery / Pickup. */
export function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: Array<{
    value: T
    label: string
    description?: string
    disabled?: boolean
  }>
  onChange: (next: T) => void
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-[13px] font-medium text-fg">
        {label}
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cx(
              'rounded-tile border px-3.5 py-3 text-left transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50',
              value === o.value
                ? 'border-brand bg-brand-soft'
                : 'border-line bg-surface hover:border-line-strong',
            )}
          >
            <span className="block text-sm font-semibold text-fg">
              {o.label}
            </span>
            {o.description ? (
              <span className="mt-0.5 block text-xs text-fg-muted">
                {o.description}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
