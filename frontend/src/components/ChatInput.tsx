import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useApp } from '../context/AppContext'
import { Icon } from './Icon'

interface Props {
  placeholder: string
  onSend: (text: string) => Promise<boolean | void> | boolean | void
  disabled?: boolean
  sending?: boolean
  large?: boolean
  footer?: React.ReactNode
  scope?: string
}

export function ChatInput({ placeholder, onSend, disabled, sending = false, large, footer, scope = 'default' }: Props) {
  const { t } = useApp()
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  const submitLock = useRef(false)
  const value = drafts[scope] ?? ''

  const setValue = (next: string) => setDrafts((current) => ({ ...current, [scope]: next }))

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    const text = value.trim()
    if (!text || disabled || sending || submitLock.current) return
    submitLock.current = true
    setIsSubmitting(true)
    try {
      const result = await onSend(text)
      if (result !== false) {
        setDrafts((current) => current[scope]?.trim() === text
          ? { ...current, [scope]: '' }
          : current)
      }
      ref.current?.focus()
    } catch {
      // L'échec conserve le brouillon pour permettre une nouvelle tentative.
    } finally {
      submitLock.current = false
      setIsSubmitting(false)
    }
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void submit()
    }
  }

  return (
    <form
      onSubmit={(e) => { void submit(e) }}
      className={`flex gap-2 rounded-lg border border-outline bg-surface p-3 shadow-md focus-within:border-primary focus-within:ring-2 focus-within:ring-primary ${
        large ? 'flex-col' : 'items-end'
      }`}
    >
      <textarea
        aria-label={placeholder}
        ref={ref}
        rows={large ? 2 : 1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKey}
        disabled={disabled}
        maxLength={5000}
        placeholder={placeholder}
        className="w-full flex-1 resize-none border-0 bg-transparent p-1.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-0 sm:text-body-lg"
      />
      <div className={`flex items-center ${large ? 'justify-between pt-1' : ''}`}>
        {large && <div className="text-body-sm text-on-surface-variant">{footer}</div>}
        <button
          type="submit"
          disabled={disabled || sending || isSubmitting || !value.trim()}
          aria-label={t('send')}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-on-primary transition-opacity hover:opacity-95 disabled:opacity-40"
        >
          <Icon name="arrow_upward" size={20} />
        </button>
      </div>
    </form>
  )
}
