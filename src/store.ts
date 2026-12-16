import { createContext, useContext } from 'react'
import {
  schema,
  demo,
  type Data,
  type Tx,
  type Due,
  type Bill,
  type Goal,
  type Loan,
  type Account,
  type Budget,
} from './finance.ts'

export const pages = ['Inicio', 'Movimientos', 'Cuentas', 'Préstamos', 'Planificación'] as const
export type Page = (typeof pages)[number]
export type Dialog =
  | {
      kind:
        | 'profile'
        | 'start'
        | 'health'
        | 'settings'
        | 'payments'
        | 'alerts'
        | 'month'
        | 'accounts'
        | 'backup'
    }
  | { kind: 'tx'; tx?: Tx }
  | { kind: 'loan' | 'detail'; loan?: Loan }
  | { kind: 'bill'; bill?: Bill }
  | { kind: 'due'; due: Due }
  | { kind: 'budget'; budget?: Budget }
  | { kind: 'goal'; goal?: Goal }
  | { kind: 'account'; account?: Account }
  | { kind: 'confirm'; title: string; text: string; action: () => void; label?: string }
export type Store = {
  d: Data
  example: boolean
  today: string
  month: string
  selectMonth: (m: string) => void
  page: Page
  go: (p: Page) => void
  open: (a: Dialog) => void
  back: () => void
  save: (d: Data, msg?: string, personal?: boolean) => void
  hidden: boolean
  money: (n: number, privateView?: boolean) => string
  toggle: () => void
  notify: (s: string) => void
  activate: () => void
}
export const Context = createContext<Store>(null!)
export const useApp = () => useContext(Context)
export const key = 'saldoclaro.v1'
export const demoKey = key + '.demo'
export function read() {
  try {
    const personal = localStorage.getItem(key)
    const raw = personal || localStorage.getItem(demoKey)
    const data = raw ? schema.parse(JSON.parse(raw)) : demo()
    return { d: data, example: !personal, error: false }
  } catch {
    return { d: demo(), example: true, error: true }
  }
}
declare global {
  interface Window {
    SaldoAndroid?: { save: (content: string) => void }
    saldoBack?: () => boolean
  }
}
