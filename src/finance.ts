import { z } from 'zod'

export function ymd(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export const asDate = (date: string) => new Date(date + 'T12:00:00')
export function shift(date: string, months: number, day = asDate(date).getDate()) {
  const d = asDate(date)
  d.setMonth(d.getMonth() + months + 1, 0)
  d.setDate(Math.min(day, d.getDate()))
  return ymd(d)
}
export function plusDays(date: string, days: number) {
  const d = asDate(date)
  d.setDate(d.getDate() + days)
  return ymd(d)
}
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('-')
export const jobs = [
  'Empleado/a',
  'Autónomo/a',
  'En desempleo',
  'Estudiante',
  'Jubilado/a',
  'Otra situación',
] as const
export const currencies = [
  'EUR',
  'USD',
  'MXN',
  'ARS',
  'COP',
  'CLP',
  'PEN',
  'GBP',
  'BRL',
  'UYU',
  'BOB',
  'CRC',
  'DOP',
  'CHF',
] as const
export const expenses = [
  'Alimentación',
  'Vivienda',
  'Transporte',
  'Ocio',
  'Suscripciones',
  'Restaurantes',
  'Compras',
  'Salud',
  'Servicios',
  'Educación',
  'Viajes',
  'Préstamos',
  'Otros',
] as const
export const incomes = [
  'Salario',
  'Trabajo extra',
  'Prestación',
  'Inversiones',
  'Regalo',
  'Otros',
] as const
export const maxMoney = 99999999999
const money = z.number().int().min(0).max(maxMoney)
const positive = money.positive()
const name = z.string().trim().min(1).max(64)
const id = z.string().regex(/^[A-Za-z0-9-]{1,60}$/)
const date = z.iso.date().refine((v) => v >= '1900-01-01' && v <= '9900-01-01')
const account = z.object({ id, name, opening: z.number().int().min(-maxMoney).max(maxMoney) })
const tx = z.object({
  id,
  name,
  date,
  account: id,
  amount: positive,
  kind: z.enum(['expense', 'income', 'transfer', 'deposit']),
  category: name,
  to: id.optional(),
  loan: id.optional(),
  bill: id.optional(),
  due: date.optional(),
})
const loan = z
  .object({
    id,
    name,
    original: positive,
    principal: positive,
    rate: z.number().min(0).max(100),
    months: z.number().int().min(1).max(600),
    first: date,
    account: id,
  })
  .refine((l) => l.original >= l.principal)
const bill = z.object({
  id,
  name,
  amount: positive,
  account: id,
  category: z.enum(expenses),
  first: date,
  monthly: z.boolean(),
})
const profile = z.object({
  name,
  job: z.enum(jobs),
  currency: z.enum(currencies),
  income: money.nullable(),
  needs: money.nullable(),
})
export const schema = z
  .object({
    version: z.literal(1),
    profile,
    accounts: z.array(account).min(1),
    txs: z.array(tx),
    loans: z.array(loan),
    bills: z.array(bill),
    goals: z.array(z.object({ id, name, target: positive, saved: money })),
    budgets: z.array(z.object({ id, category: z.enum(expenses), limit: positive })),
  })
  .refine((d) => {
    const all = [...d.accounts, ...d.txs, ...d.loans, ...d.bills, ...d.goals, ...d.budgets]
    const ids = new Set(d.accounts.map((a) => a.id))
    const loans = new Set(d.loans.map((l) => l.id))
    const bills = new Set(d.bills.map((b) => b.id))
    return (
      all.length === new Set(all.map((x) => x.id)).size &&
      d.budgets.length === new Set(d.budgets.map((b) => b.category)).size &&
      [...d.loans, ...d.bills].every((x) => ids.has(x.account)) &&
      d.txs.every(
        (t) =>
          ids.has(t.account) &&
          (t.kind !== 'transfer' || (!!t.to && t.to !== t.account && ids.has(t.to))) &&
          (!t.to || t.kind === 'transfer') &&
          (!t.loan || loans.has(t.loan)) &&
          (!t.bill || bills.has(t.bill)),
      )
    )
  })
export type Data = z.infer<typeof schema>
export type Profile = Data['profile']
export type Tx = Data['txs'][number]
export type Loan = Data['loans'][number]
export type Bill = Data['bills'][number]
export type Account = Data['accounts'][number]
export type Goal = Data['goals'][number]
export type Budget = Data['budgets'][number]
export type Due = {
  id: string
  name: string
  date: string
  amount: number
  account: string
  category: string
  type: 'loan' | 'bill'
}
export function cents(raw: string, signed = false) {
  const clean = raw.trim().replace(',', '.')
  const n = Math.round(Number(clean) * 100)
  if (!/^-?(?:\d+|\d*\.\d{1,2})$/.test(clean) || Math.abs(n) > maxMoney || (!signed && n < 0))
    throw new Error(
      'Introduce un importe válido con dos decimales como máximo, sin separadores de miles.',
    )
  return n
}
export function blank(user: Profile, opening: number, accountName = 'Cuenta principal'): Data {
  return {
    version: 1,
    profile: user,
    accounts: [{ id: uid(), name: accountName, opening }],
    txs: [],
    loans: [],
    bills: [],
    goals: [],
    budgets: [],
  }
}
export const sum = <T>(a: T[], fn: (v: T) => number) => a.reduce((s, v) => s + fn(v), 0)
export function balance(d: Data, account?: string) {
  return (
    sum(d.accounts, (a) => (!account || a.id === account ? a.opening : 0)) +
    sum(d.txs, (t) => {
      const incoming = t.kind === 'transfer' && (!account || t.to === account) ? t.amount : 0
      return (
        incoming +
        (!account || account === t.account
          ? t.kind === 'income' || t.kind === 'deposit'
            ? t.amount
            : -t.amount
          : 0)
      )
    })
  )
}
export function totals(d: Data, month: string) {
  const list = d.txs.filter((t) => t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date))
  return {
    list,
    income: sum(list, (t) => (t.kind === 'income' ? t.amount : 0)),
    expense: sum(list, (t) => (t.kind === 'expense' ? t.amount : 0)),
  }
}
// Cuota fija mensual (sistema francés). Redondeo a céntimos en cada vencimiento.
export function plan(l: Loan) {
  const i = l.rate / 1200
  const fixed = Math.round(
    i ? (l.principal * i) / -Math.expm1(-l.months * Math.log1p(i)) : l.principal / l.months,
  )
  let left = l.principal
  const rows = []
  for (let n = 0; n < l.months && left > 0; n++) {
    const interest = Math.round(left * i)
    const capital = n === l.months - 1 ? left : Math.min(left, Math.max(1, fixed - interest))
    left -= capital
    rows.push({ date: shift(l.first, n), capital, interest, amount: capital + interest, left })
  }
  return rows
}
export function loanInfo(l: Loan, d: Data) {
  const rows = plan(l)
  const paid = d.txs.filter((t) => t.loan === l.id && t.kind === 'expense').length
  const next = rows[paid]
  const left = paid ? (rows[paid - 1]?.left ?? 0) : l.principal
  return { rows, paid, next, left }
}
export function upcoming(d: Data): Due[] {
  const dues: Due[] = []
  for (const l of d.loans) {
    const { next } = loanInfo(l, d)
    if (next)
      dues.push({
        id: l.id,
        name: l.name,
        account: l.account,
        date: next.date,
        amount: next.amount,
        category: 'Préstamos',
        type: 'loan',
      })
  }
  for (const b of d.bills) {
    const paid = d.txs.filter((t) => t.bill === b.id).length
    if (!paid || b.monthly)
      dues.push({
        id: b.id,
        name: b.name,
        account: b.account,
        date: shift(b.first, paid),
        amount: b.amount,
        category: b.category,
        type: 'bill',
      })
  }
  return dues.sort((a, b) => a.date.localeCompare(b.date))
}
export function pay(d: Data, item: Due, date: string, account: string): Data {
  const actual = upcoming(d).find((x) => x.id === item.id)
  if (!actual || actual.date !== item.date || actual.amount !== item.amount)
    throw Error('Vuelve a abrir el pago para actualizar la cuota.')
  const movement: Tx = {
    id: uid(),
    name: item.name,
    date,
    amount: item.amount,
    account,
    category: item.category,
    kind: 'expense',
    due: item.date,
    ...(item.type === 'loan' ? { loan: item.id } : { bill: item.id }),
  }
  return { ...d, txs: [movement, ...d.txs] }
}
export function removeTx(d: Data, item: Tx): Data {
  if (item.loan || item.bill) {
    if (item.kind === 'deposit') throw Error('Gestiona el desembolso desde Préstamos.')
    const last = d.txs.find(
      (t) => t.kind === 'expense' && (item.loan ? t.loan === item.loan : t.bill === item.bill),
    )
    if (last?.id !== item.id) throw Error('Primero deshaz el último pago de esta serie.')
  }
  return { ...d, txs: d.txs.filter((t) => t.id !== item.id) }
}
// Referencias de planificación editables. La falta de empleo no resta puntos.
export function health(d: Data, today: string) {
  const p = d.profile
  const target = p.job === 'Empleado/a' || p.job === 'Jubilado/a' ? 3 : 6
  const { income, expense } = totals(d, today.slice(0, 7))
  const monthly = p.income ?? income
  const cost = p.needs ?? expense
  const dues = sum(d.loans, (l) => loanInfo(l, d).next?.amount ?? 0)
  const cover = cost ? Math.max(0, balance(d)) / cost : 0
  const margin = monthly ? (monthly - Math.max(cost, expense)) / monthly : 0
  const debt = monthly ? dues / monthly : dues ? 1 : 0
  const clamp = (n: number) => Math.min(1, Math.max(0, n))
  const hasData = cost > 0 && (monthly > 0 || p.income === 0)
  const parts = [
    Math.round(40 * clamp(cover / target)),
    Math.round(30 * clamp(margin / 0.25)),
    Math.round(30 * clamp(1 - debt / 0.5)),
  ]
  const score = sum(parts, (x) => x)
  const label = !hasData
    ? 'Sin calcular'
    : score >= 90
      ? 'Excelente'
      : score >= 75
        ? 'Muy buena'
        : score >= 60
          ? 'Buena'
          : score >= 40
            ? 'Mejorable'
            : 'En riesgo'
  const tip = !hasData
    ? 'Indica tus ingresos (pueden ser 0) y un gasto mensual mayor que 0 para ver tu análisis.'
    : !monthly
      ? 'Tu saldo cubre ' +
        cover.toFixed(1).replace('.', ',') +
        ' meses de gastos. Prioriza los esenciales mientras recuperas ingresos.'
      : cover < target
        ? 'Te faltan ' +
          (target - cover).toFixed(1).replace('.', ',') +
          ' meses de gastos para alcanzar tu reserva de ' +
          target +
          ' meses.'
        : debt > 0.35
          ? 'Vigila las cuotas antes de asumir otra deuda.'
          : margin < 0.15
            ? 'Revisa tus gastos para ampliar el margen mensual.'
            : 'Mantén tu fondo de emergencia y revisa tus gastos cada mes.'
  return { score, parts, label, tip, cover, margin, debt, target, hasData, dues, monthly, cost }
}

export function demo(today = ymd()): Data {
  const d = blank({ name: 'Álex', currency: 'EUR', job: 'Empleado/a', income: 285000, needs: 128000 }, 0)
  const a = d.accounts[0].id
  d.accounts.push({ id: uid(), name: 'Ahorros', opening: 850000 })
  function add(
    name: string,
    category: string,
    amount: number,
    days: number,
    kind: Tx['kind'] = 'expense',
  ) {
    d.txs.push({
      id: uid(),
      account: a,
      name,
      amount,
      category,
      date: plusDays(today, -Math.min(days, asDate(today).getDate() - 1)),
      kind,
    })
  }
  add('Mercadona', 'Alimentación', 6240, 0)
  add('Nómina', 'Salario', 285000, 1, 'income')
  add('Netflix', 'Suscripciones', 1299, 1)
  add('Repsol', 'Transporte', 5000, 2)
  add('Café Central', 'Restaurantes', 480, 3)
  add('Zara', 'Compras', 6590, 4)
  add('Electricidad', 'Servicios', 7866, 5)
  add('Alquiler', 'Vivienda', 82000, 6)
  add('Abono de transporte', 'Transporte', 4800, 8)
  const last = shift(today, -1)
  d.txs.push(
    {
      id: uid(),
      name: 'Nómina',
      kind: 'income',
      amount: 285000,
      category: 'Salario',
      date: last,
      account: a,
    },
    {
      id: uid(),
      name: 'Alquiler',
      kind: 'expense',
      amount: 82000,
      category: 'Vivienda',
      date: last.slice(0, 8) + '01',
      account: a,
    },
  )
  d.accounts[0].opening = 1248050 - balance(d)
  d.loans = [
    {
      id: uid(),
      name: 'Préstamo del coche',
      account: a,
      original: 1500000,
      principal: 864000,
      months: 28,
      rate: 4.5,
      first: plusDays(today, 2),
    },
  ]
  d.bills = [
    {
      id: uid(),
      name: 'Spotify Premium',
      account: a,
      amount: 1199,
      first: plusDays(today, 4),
      category: 'Suscripciones',
      monthly: true,
    },
    {
      id: uid(),
      name: 'Internet y móvil',
      account: a,
      amount: 4590,
      first: plusDays(today, 7),
      category: 'Servicios',
      monthly: true,
    },
    {
      id: uid(),
      name: 'Alquiler',
      account: a,
      amount: 82000,
      first: plusDays(today, 15),
      category: 'Vivienda',
      monthly: true,
    },
  ]
  d.goals = [
    { id: uid(), name: 'Viaje de verano', target: 240000, saved: 156000 },
    { id: uid(), name: 'Fondo de emergencia', target: 600000, saved: 520000 },
  ]
  d.budgets = [
    { id: uid(), category: 'Alimentación', limit: 35000 },
    { id: uid(), category: 'Transporte', limit: 15000 },
    { id: uid(), category: 'Restaurantes', limit: 12000 },
  ]
  return d
}
