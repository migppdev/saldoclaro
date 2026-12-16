import { useApp } from './store.ts'
import { useEffect, useRef, type ReactNode } from 'react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  CarFront,
  ChevronRight,
  Clapperboard,
  Coins,
  CreditCard,
  Ellipsis,
  Gift,
  HandCoins,
  HeartPulse,
  House,
  Landmark,
  Plane,
  Plus,
  Plug,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Utensils,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react'
import { balance, asDate, plusDays, ymd, type Tx, type Data, type Due, type health } from './finance.ts'

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export function formatDay(date: string, relative = true) {
  if (relative && date === ymd()) return 'Hoy'
  if (relative && date === plusDays(ymd(), -1)) return 'Ayer'
  return asDate(date)
    .toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      ...(date.slice(0, 4) !== ymd().slice(0, 4) ? { year: 'numeric' } : {}),
    })
    .replace('.', '')
}
export const monthLabel = (m: string) =>
  cap(asDate(m + '-01').toLocaleDateString('es-ES', { month: 'long' })) + ' ' + m.slice(0, 4)

export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement
    document.body.style.overflow = 'hidden'
    box.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = ''
      before?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <div
      className="backdrop"
      onMouseDown={(e) => {
        if (e.currentTarget === e.target) close()
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal
        aria-label={title}
        tabIndex={-1}
        ref={box}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
          if (e.key === 'Tab') {
            const elements = box.current!.querySelectorAll<HTMLElement>(
              'button:not(:disabled),input:not(:disabled):not([type=hidden]),select:not(:disabled),a[href]',
            )
            const first = elements[0],
              last = elements[elements.length - 1]
            if (e.shiftKey && [first, box.current].includes(document.activeElement as HTMLElement)) {
              e.preventDefault()
              last?.focus()
            }
            if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault()
              first?.focus()
            }
          }
        }}
      >
        <div className="modalHead">
          <h2>{title}</h2>
          <button className="iconbtn" aria-label="Cerrar" type="button" onClick={close}>
            <X />
          </button>
        </div>
        <div className="modalBody">{children}</div>
      </div>
    </div>
  )
}

export function Avatar() {
  return (
    <svg viewBox="0 0 48 48" className="avatar" aria-hidden="true">
      <circle cx="24" cy="24" r="24" fill="#f3d9b7" />
      <path d="M5 39q19-16 38 0A24 24 0 0 1 5 39" fill="#277563" />
      <path d="M18 26h12v8q-5 7-12 0" fill="#e69a69" />
      <path
        fill="#f5b788"
        d="M13 18q0-12 12-10 12 0 11 13c6-3 4 6 0 6q-3 9-11 8-10 0-12-9c-5 0-6-8 0-5"
      />
      <path
        fill="#342d2a"
        d="M12 22q-5-8 1-12 0-5 7-5 6-5 11 0 8-1 6 7 4 3-1 11l-2-2-1-8q-8 5-15 0-4 0-4 9Z"
      />
      <path fill="#3b3029" d="M14 23q4 8 9 5l3-1 6 2 4-6q0 12-11 12-11 0-11-12" />
      <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" fill="none" d="M23 30q3 2 6-1" />
      <g fill="#292728">
        <circle cx="20" cy="22" r="1.3" />
        <circle cx="31" cy="22" r="1.3" />
      </g>
      <path
        stroke="#3b3029"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        d="M17 19q2-2 5-1m6 0q3-1 5 1"
      />
    </svg>
  )
}

const styles: Record<string, [LucideIcon, string]> = {
  Alimentación: [ShoppingCart, 'mint'],
  Vivienda: [House, 'purple'],
  Transporte: [CarFront, 'blue'],
  Ocio: [Clapperboard, 'pink'],
  Suscripciones: [CreditCard, 'purple'],
  Restaurantes: [Utensils, 'orange'],
  Compras: [ShoppingBag, 'pink'],
  Salud: [HeartPulse, 'pink'],
  Servicios: [Plug, 'yellow'],
  Educación: [BookOpen, 'blue'],
  Viajes: [Plane, 'blue'],
  Préstamos: [Landmark, 'purple'],
  Salario: [BriefcaseBusiness, 'blue'],
  'Trabajo extra': [HandCoins, 'mint'],
  Prestación: [Coins, 'mint'],
  Inversiones: [TrendingUp, 'mint'],
  Regalo: [Gift, 'purple'],
  Traspaso: [ArrowLeftRight, 'blue'],
  Financiación: [Landmark, 'mint'],
  Cuenta: [Wallet, 'mint'],
}
export function CategoryIcon({ category, name = '' }: { category: string; name?: string }) {
  const [Icon, color] = styles[category] || [Ellipsis, 'gray']
  if (name.toLowerCase() === 'netflix')
    return (
      <span className="category netflix" aria-hidden="true">
        <svg viewBox="0 0 20 30">
          <path d="M2 1h5v27l-5 1zm11 0h5v28l-5-1z" fill="#be0016" />
          <path d="M2 1h5l11 28-5-1z" fill="#ff1028" />
        </svg>
      </span>
    )
  return (
    <span className={'category ' + color}>
      <Icon size={21} />
    </span>
  )
}
export function TxList({
  items,
  d,
  money,
  open,
}: {
  items: Tx[]
  d: Data
  money: (n: number) => string
  open: (t: Tx) => void
}) {
  return (
    <div className="rows">
      {items.map((t) => {
        const incoming = t.kind === 'income' || t.kind === 'deposit'
        const account = d.accounts.find((a) => t.account === a.id)?.name
        return (
          <button className="txrow" key={t.id} onClick={() => open(t)}>
            <CategoryIcon category={t.category} name={t.name} />
            <span className="maintext">
              <strong>{t.name}</strong>
              <small>
                {t.category}
                {t.kind === 'transfer'
                  ? ' · ' + account + ' → ' + d.accounts.find((a) => a.id === t.to)?.name
                  : ''}
              </small>
            </span>
            <span className="txdate">{formatDay(t.date)}</span>
            <span className={'txamount ' + (incoming ? 'green' : '')}>
              {incoming ? '+' : t.kind === 'transfer' ? '' : '−'}
              {money(t.amount)}
            </span>
          </button>
        )
      })}
    </div>
  )
}
export function DueList({
  items,
  money,
  open,
}: {
  items: Due[]
  money: (n: number) => string
  open: (item: Due) => void
}) {
  return (
    <div className="rows">
      {items.map((item) => (
        <button className="duerow" key={item.id} onClick={() => open(item)}>
          <span className={'calendarbox ' + (item.date < ymd() ? 'late' : '')}>
            <strong>{item.date.slice(-2)}</strong>
            <span>{asDate(item.date).toLocaleDateString('es-ES', { month: 'short' }).slice(0, 3)}</span>
          </span>
          <span className="maintext">
            <strong>{item.name}</strong>
            <small>
              {item.date < ymd() ? 'Vencido · ' : ''}
              {item.type === 'loan' ? 'Cuota mensual' : item.category}
            </small>
          </span>
          <b>{money(item.amount)}</b>
        </button>
      ))}
    </div>
  )
}
export function Empty({ children, icon: Icon = Wallet }: { children: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="empty">
      <Icon size={27} />
      {children}
    </div>
  )
}
export function Progress({ value }: { value: number }) {
  return (
    <div className={'progress ' + (value > 1 ? 'over' : '')}>
      <div style={{ width: Math.min(100, Math.max(0, value * 100)) + '%' }} />
    </div>
  )
}
export function Gauge({ h }: { h: ReturnType<typeof health> }) {
  const point = (v: number) => [120 - 101 * Math.cos(Math.PI * v), 118 - 101 * Math.sin(Math.PI * v)]
  const [x, y] = point(h.score / 100)
  return (
    <div className="gauge">
      <svg viewBox="0 0 240 136" aria-hidden="true">
        {['#f58878', '#ffb56a', '#f7d564', '#98d498', '#20ad83'].map((col, i) => (
          <path
            key={i}
            d={
              'M ' +
              point(0.2 * i + 0.024).join(' ') +
              ' A 101 101 0 0 1 ' +
              point(0.2 * (i + 1) - 0.024).join(' ')
            }
            fill="none"
            stroke={h.hasData ? col : '#e1eae5'}
            strokeWidth={12}
            strokeLinecap="round"
          />
        ))}
        {h.hasData && <circle cx={x} cy={y} fill="#134d3d" stroke="#fff" strokeWidth="3" r="9" />}
      </svg>
      <div>
        <strong>{h.hasData ? h.score : '–'}</strong>
        <span> / 100</span>
      </div>
    </div>
  )
}
export function Flow({ income, amount }: { income?: boolean; amount: string }) {
  return (
    <div className="flow">
      <span className={income ? 'in' : 'out'}>{income ? <ArrowDownLeft /> : <ArrowUpRight />}</span>
      <div>
        <small>{income ? 'Ingresos' : 'Gastos'}</small>
        <strong>{amount}</strong>
      </div>
    </div>
  )
}

export function AccountList() {
  const { d, money, open } = useApp()
  return (
    <>
      {d.accounts.map((a) => (
        <button key={a.id} className="item" onClick={() => open({ kind: 'account', account: a })}>
          <CategoryIcon category="Cuenta" />
          <span className="maintext">{a.name}</span>
          <b>{money(balance(d, a.id))}</b>
          <ChevronRight size={18} />
        </button>
      ))}
      <button className="outline wide" onClick={() => open({ kind: 'account' })}>
        <Plus />
        Añadir cuenta
      </button>
    </>
  )
}
