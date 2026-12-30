import * as React from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import * as ProgressPrimitive from '@radix-ui/react-progress'
// Radix Select provides keyboard accessibility (Escape, arrows, focus management).
import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { parseAmount } from '../lib/amounts'

const inputBase =
  'flex h-[var(--control-height)] w-full min-w-0 rounded-[var(--radius-btn)] border border-[var(--line)] bg-[var(--panel)] px-[var(--control-padding-x)] text-[var(--control-font-size)] leading-[var(--control-line-height)] text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = '', ...props },
  ref
) {
  return <input ref={ref} className={`${inputBase} ${className}`.trim()} {...props} />
})

Input.displayName = 'Input'

export function formatCentsInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '')
  if (digits === '') return ''
  const padded = digits.padStart(3, '0')
  return `${padded.slice(0, -2)}.${padded.slice(-2)}`
}

export interface MoneyInputProps
  extends Omit<InputProps, 'onChange' | 'type' | 'inputMode' | 'value'> {
  value: string
  onChange: (value: string) => void
}

export const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput(
  { value, onChange, onFocus, onClick, className = '', ...props },
  ref
) {
  const innerRef = React.useRef<HTMLInputElement | null>(null)
  const moveCaret = React.useRef(false)
  const shown = value === '' ? '' : (parseAmount(value)?.toFixed(2) ?? '')

  React.useLayoutEffect(() => {
    if (!moveCaret.current) return
    moveCaret.current = false
    const el = innerRef.current
    if (el !== null && document.activeElement === el) {
      const end = el.value.length
      el.setSelectionRange(end, end)
    }
  }, [shown])

  return (
    <Input
      {...props}
      ref={(node) => {
        innerRef.current = node
        if (typeof ref === 'function') ref(node)
        else if (ref !== null) ref.current = node
      }}
      type="text"
      inputMode="decimal"
      value={shown}
      onChange={(e) => {
        moveCaret.current = true
        onChange(formatCentsInput(e.target.value))
      }}
      onFocus={(e) => {
        e.currentTarget.select()
        onFocus?.(e)
      }}
      onClick={(e) => {
        e.currentTarget.select()
        onClick?.(e)
      }}
      className={className}
    />
  )
})

MoneyInput.displayName = 'MoneyInput'

export interface CheckboxProps
  extends React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> {}

export const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  CheckboxProps
>(function Checkbox({ className = '', ...props }, ref) {
  return (
    <CheckboxPrimitive.Root
      ref={ref}
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-[var(--line)] bg-[var(--panel)] text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-[var(--accent)] data-[state=checked]:bg-[var(--accent)] data-[state=checked]:text-[#062E22] ${className}`.trim()}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
        <Check className="h-3.5 w-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
})

Checkbox.displayName = 'Checkbox'

export interface SwitchProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'onChange'> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  'aria-label': string
}

export function Switch({
  checked,
  onCheckedChange,
  'aria-label': ariaLabel,
  disabled = false,
  className = '',
  ...props
}: SwitchProps) {
  return (
    <button
      {...props}
      type="button"
      role="switch"
      aria-label={ariaLabel}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      style={{ background: checked ? 'var(--accent)' : 'var(--panel-raised)' }}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-[var(--line-strong)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-3.5 w-3.5 rounded-full bg-[var(--text)] transition-transform ${checked ? 'translate-x-[18px]' : 'translate-x-[2px]'}`}
      />
    </button>
  )
}

export interface ProgressProps
  extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
  value?: number
}

export const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  ProgressProps
>(function Progress({ className = '', value = 0, ...props }, ref) {
  return (
    <ProgressPrimitive.Root
      ref={ref}
      className={`relative h-2 w-full overflow-hidden rounded-full bg-[var(--panel-raised)] ${className}`.trim()}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className="h-full bg-[var(--accent)] transition-all"
        style={{ transform: `translateX(-${100 - Math.min(100, Math.max(0, value))}%)` }}
      />
    </ProgressPrimitive.Root>
  )
})

Progress.displayName = 'Progress'

const selectTriggerBase =
  'flex h-[var(--control-height)] w-full items-center justify-between gap-2 rounded-[var(--radius-btn)] border border-[var(--line)] bg-[var(--panel)] px-[var(--control-padding-x)] text-[var(--control-font-size)] leading-[var(--control-line-height)] text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50'

export interface SelectTriggerProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> {
  placeholder?: string
}

export const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  SelectTriggerProps
>(function SelectTrigger({ className = '', children, placeholder, ...props }, ref) {
  return (
    <SelectPrimitive.Trigger
      ref={ref}
      className={`${selectTriggerBase} ${className}`.trim()}
      {...props}
    >
      {children ?? <SelectPrimitive.Value placeholder={placeholder} />}
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="h-4 w-4 opacity-70" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
})

SelectTrigger.displayName = 'SelectTrigger'

export const SelectValue = SelectPrimitive.Value

export const SelectIcon = SelectPrimitive.Icon

export const SelectPortal = SelectPrimitive.Portal

export const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(function SelectContent({ className = '', children, ...props }, ref) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        className={`harta-select-content relative z-50 min-w-[8rem] overflow-hidden rounded-[var(--radius-select)] border border-[var(--line)] bg-[var(--panel-raised)] text-[var(--text)] shadow-md ${className}`.trim()}
        {...props}
        style={{ ...props.style, transformOrigin: 'var(--radix-select-content-transform-origin)' }}
      >
        <SelectPrimitive.ScrollUpButton className="flex items-center justify-center py-1">
          <ChevronUp className="h-4 w-4" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="p-1">
          {children}
        </SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex items-center justify-center py-1">
          <ChevronDown className="h-4 w-4" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
})

SelectContent.displayName = 'SelectContent'

export const SelectGroup = SelectPrimitive.Group

export const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(function SelectLabel({ className = '', ...props }, ref) {
  return (
    <SelectPrimitive.Label
      ref={ref}
      className={`px-2 py-1.5 text-xs font-semibold text-[var(--muted)] ${className}`.trim()}
      {...props}
    />
  )
})

SelectLabel.displayName = 'SelectLabel'

export const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(function SelectItem({ className = '', children, ...props }, ref) {
  return (
    <SelectPrimitive.Item
      ref={ref}
      className={`relative flex w-full cursor-default select-none items-center rounded-[4px] py-1.5 pl-8 pr-2 text-sm text-[var(--text)] outline-none focus:bg-[var(--panel)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 ${className}`.trim()}
      {...props}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="h-4 w-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
})

SelectItem.displayName = 'SelectItem'

export const SelectItemText = SelectPrimitive.ItemText
export const SelectItemIndicator = SelectPrimitive.ItemIndicator
export const SelectSeparator = SelectPrimitive.Separator
export const SelectViewport = SelectPrimitive.Viewport

export const Select = {
  Root: SelectPrimitive.Root,
  Trigger: SelectTrigger,
  Value: SelectValue,
  Icon: SelectIcon,
  Portal: SelectPortal,
  Content: SelectContent,
  Viewport: SelectViewport,
  Group: SelectGroup,
  Label: SelectLabel,
  Item: SelectItem,
  ItemText: SelectItemText,
  ItemIndicator: SelectItemIndicator,
  Separator: SelectSeparator,
}

export default Select
