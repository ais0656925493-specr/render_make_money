'use client'

import React from 'react'
import { createPortal } from 'react-dom'
import countries from '@/data/phoneCountries.json'

type PhoneCountry = { name: string; iso2: string; dialCode: string }

const PHONE_COUNTRIES = countries as PhoneCountry[]
const BY_ISO = new Map(PHONE_COUNTRIES.map((c) => [c.iso2, c]))
const MAX_DIGITS = 25

function digitsOnly(value: string) {
  return value.replace(/\D/g, '')
}

/** Số đã lưu gồm cả đầu số. Nhiều nước dùng chung một đầu số (NANP +1) thì ưu tiên country theo IP. */
function pickCountry(digits: string, preferredIso: string): PhoneCountry {
  const preferred = BY_ISO.get(preferredIso) ?? BY_ISO.get('us')!
  if (!digits) return preferred

  let best: PhoneCountry[] = []
  for (const country of PHONE_COUNTRIES) {
    if (!digits.startsWith(country.dialCode)) continue
    if (!best.length || country.dialCode.length > best[0].dialCode.length) best = [country]
    else if (country.dialCode.length === best[0].dialCode.length) best.push(country)
  }
  if (!best.length) return preferred
  return (
    best.find((c) => c.iso2 === preferredIso) ??
    best.find((c) => c.iso2 === 'us') ??
    best[0]
  )
}

function Flag({ iso2 }: { iso2: string }) {
  return (
    <span className="phone-flag" aria-hidden>
      <span className="react-tel-input">
        <span className={`flag ${iso2}`} />
      </span>
    </span>
  )
}

type MenuPlace = { top: number; left: number; width: number; maxHeight: number }

function placeMenu(anchor: HTMLElement): MenuPlace {
  const rect = anchor.getBoundingClientRect()
  const width = Math.min(Math.max(rect.width, 280), window.innerWidth - 16)
  let left = rect.left
  if (left + width > window.innerWidth - 8) left = Math.max(8, window.innerWidth - 8 - width)
  const spaceBelow = window.innerHeight - rect.bottom - 8
  const spaceAbove = rect.top - 8
  const openUp = spaceBelow < 220 && spaceAbove > spaceBelow
  const maxHeight = Math.max(160, Math.min(280, openUp ? spaceAbove : spaceBelow))
  const top = openUp ? Math.max(8, rect.top - maxHeight - 4) : rect.bottom + 4
  return { top, left, width, maxHeight }
}

export type PhoneFieldProps = {
  /** ISO 3166-1 alpha-2 từ IP. Chỉ áp khi người dùng chưa chọn quốc gia. */
  country: string
  /** Toàn bộ chữ số, gồm đầu số. Rỗng nếu chưa nhập số quốc gia. */
  value: string
  invalid?: boolean
  onChange: (digits: string) => void
  compact?: boolean
  placeholder?: string
}

export default function PhoneField({ country, value, invalid, compact, placeholder, onChange }: PhoneFieldProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)
  const searchRef = React.useRef<HTMLInputElement>(null)
  const [iso, setIso] = React.useState(() => pickCountry(digitsOnly(value), country).iso2)
  const [picked, setPicked] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const [place, setPlace] = React.useState<MenuPlace | null>(null)

  React.useEffect(() => {
    if (picked) return
    const digits = digitsOnly(value)
    if (digits) {
      setIso(pickCountry(digits, country).iso2)
      return
    }
    if (BY_ISO.has(country)) setIso(country)
  }, [country, value, picked])

  const selected = BY_ISO.get(iso) ?? BY_ISO.get('us')!
  const stored = digitsOnly(value)
  const national = stored.startsWith(selected.dialCode)
    ? stored.slice(selected.dialCode.length)
    : stored

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, '')
    const list = q
      ? PHONE_COUNTRIES.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.iso2.includes(q) ||
            c.dialCode.startsWith(q),
        )
      : PHONE_COUNTRIES
    if (q) return list
    const preferred = list.filter((c) => c.iso2 === selected.iso2)
    const rest = list.filter((c) => c.iso2 !== selected.iso2)
    return [...preferred, ...rest]
  }, [query, selected.iso2])

  const reposition = React.useCallback(() => {
    if (!rootRef.current) return
    setPlace(placeMenu(rootRef.current))
  }, [])

  React.useLayoutEffect(() => {
    if (!open) return
    reposition()
    const onScroll = () => reposition()
    window.addEventListener('resize', onScroll)
    window.addEventListener('scroll', onScroll, true)
    const id = window.setTimeout(() => searchRef.current?.focus(), 0)
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open, reposition])

  React.useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const commit = (nextIso: string, nationalDigits: string) => {
    const next = BY_ISO.get(nextIso) ?? selected
    const maxNational = Math.max(0, MAX_DIGITS - next.dialCode.length)
    const clipped = nationalDigits.slice(0, maxNational)
    onChange(clipped ? next.dialCode + clipped : '')
  }

  const onNationalChange = (raw: string) => {
    const trimmed = raw.trim()
    let next = digitsOnly(trimmed)
    if (trimmed.startsWith('+') || trimmed.startsWith('00')) {
      if (next.startsWith('00')) next = next.slice(2)
      if (next.startsWith(selected.dialCode)) next = next.slice(selected.dialCode.length)
    }
    commit(selected.iso2, next)
  }

  const chooseCountry = (nextIso: string) => {
    setPicked(true)
    setIso(nextIso)
    setOpen(false)
    setQuery('')
    commit(nextIso, national)
  }

  const menu =
    open && place
      ? createPortal(
          <div
            ref={menuRef}
            className="phone-menu"
            style={{ top: place.top, left: place.left, width: place.width, maxHeight: place.maxHeight }}
            role="listbox"
            aria-label={selected.name}
          >
            <div className="phone-menu__search">
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                aria-label="Search"
                autoComplete="off"
              />
            </div>
            <ul className="phone-menu__list">
              {filtered.length === 0 ? (
                <li className="phone-menu__empty">No results</li>
              ) : (
                filtered.map((c) => {
                  const active = c.iso2 === selected.iso2
                  return (
                    <li key={c.iso2}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={active ? 'is-active' : undefined}
                        onClick={() => chooseCountry(c.iso2)}
                      >
                        <Flag iso2={c.iso2} />
                        <span className="phone-menu__name">{c.name}</span>
                        <span className="phone-menu__code">+{c.dialCode}</span>
                      </button>
                    </li>
                  )
                })
              )}
            </ul>
          </div>,
          document.body,
        )
      : null

  return (
    <div
      ref={rootRef}
      dir="ltr"
      className={`phone-field${compact ? ' phone-field--compact' : ''}${invalid ? ' is-invalid' : ''}${open ? ' is-open' : ''}`}
    >
      <button
        type="button"
        className="phone-field__cc"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${selected.name} +${selected.dialCode}`}
        onClick={() => {
          setQuery('')
          setOpen((v) => !v)
        }}
      >
        <Flag iso2={selected.iso2} />
        <span className="phone-field__dial">+{selected.dialCode}</span>
        <svg className="phone-field__chevron" width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <path d="M2.2 4.2 L6 8 L9.8 4.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <input
        className="phone-field__input"
        type="tel"
        name="phone"
        inputMode="tel"
        autoComplete="tel-national"
        dir="ltr"
        aria-label="Phone number"
        placeholder={placeholder}
        value={national}
        onChange={(e) => onNationalChange(e.target.value)}
      />
      {menu}
    </div>
  )
}
