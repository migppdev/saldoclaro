import { useState, type ReactNode } from 'react'
import { ChevronRight, Trash2 } from 'lucide-react'
import {
  balance,
  blank,
  cents,
  currencies,
  expenses,
  incomes,
  jobs,
  loanInfo,
  plan,
  removeTx,
  shift,
  sum,
  uid,
  type Account,
  type Bill,
  type Budget,
  type Goal,
  type Loan,
  type Profile,
  type Tx,
} from './finance.ts'
import { useApp } from './store.ts'
import { Modal } from './ui.tsx'

export type Fields = Record<string, string>
const val = (c?: number | null) => (c == null ? '' : String(c / 100).replace('.', ','))
const value = (raw: string) => {
  const amount = cents(raw)
  if (!amount) throw Error('El importe debe ser mayor que cero.')
  return amount
}
const maybe = (raw: string) => (raw ? cents(raw) : null)
const checkName = (s: string) => {
  if (!s.trim()) throw Error('El nombre no puede estar vacío.')
  return s.trim()
}
const field = (name: string, label: string, text = '', placeholder = '') => (
  <label>
    {label}
    <input
      required
      name={name}
      defaultValue={text}
      placeholder={placeholder}
      maxLength={64}
      autoComplete="off"
    />
  </label>
)
const amount = (name: string, label: string, c?: number | null, required = true) => (
  <label>
    {label}
    <input
      required={required}
      name={name}
      defaultValue={val(c)}
      placeholder={required ? '0,00' : 'Opcional'}
      inputMode="decimal"
      maxLength={14}
      autoComplete="off"
    />
  </label>
)
const date = (name: string, label: string, d: string, max = '2125-12-31') => (
  <label>
    {label}
    <input type="date" name={name} defaultValue={d} min="1900-01-01" max={max} required />
  </label>
)
const choice = (name: string, label: string, opts: readonly string[], v?: string) => (
  <label>
    {label}
    <select name={name} defaultValue={v}>
      {opts.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  </label>
)
const update = <T extends { id: string }>(items: T[], item: T) =>
  items.some((x) => x.id === item.id)
    ? items.map((x) => (x.id === item.id ? item : x))
    : [item, ...items]
const del = <T extends { id: string }>(items: T[], item: T) => items.filter((x) => x.id !== item.id)
export function AccountField({
  selected,
  name = 'account',
  label = 'Cuenta',
}: {
  selected?: string
  name?: string
  label?: string
}) {
  const { d } = useApp()
  return (
    <label>
      {label}
      <select name={name} defaultValue={selected}>
        {d.accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Form({
  title,
  children,
  submit,
  label = 'Guardar',
  remove,
  warning = 'Esta acción no se puede deshacer.',
}: {
  title: string
  children: ReactNode
  submit: (v: Fields) => void
  label?: string
  remove?: () => void
  warning?: string
}) {
  const { open, back } = useApp()
  const [err, error] = useState('')
  return (
    <Modal title={title} close={back}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          try {
            submit(Object.fromEntries(new FormData(e.currentTarget)) as Fields)
          } catch (e) {
            error((e as Error).message)
          }
        }}
      >
        {children}
        {err && (
          <div role="alert" className="warning">
            {err}
          </div>
        )}
        <button className="primary wide" type="submit">
          {label}
        </button>
        {remove && (
          <button
            className="remove"
            type="button"
            onClick={() =>
              open({ kind: 'confirm', title: '¿Eliminar este registro?', text: warning, action: remove })
            }
          >
            <Trash2 size={16} />
            Eliminar
          </button>
        )}
      </form>
    </Modal>
  )
}

export function ProfileForm({ start }: { start: boolean }) {
  const { d, save } = useApp()
  const p = start ? undefined : d.profile
  return (
    <Form
      title={start ? 'Empezar con mis datos' : 'Perfil financiero'}
      label={start ? 'Crear mi perfil' : 'Guardar perfil'}
      submit={(v) => {
        const profile: Profile = {
          name: checkName(v.name),
          job: v.job as Profile['job'],
          income: maybe(v.income),
          needs: maybe(v.needs),
          currency: (v.currency || d.profile.currency) as Profile['currency'],
        }
        if (start) save(blank(profile, cents(v.opening, true)), 'Perfil creado', true)
        else save({ ...d, profile })
      }}
    >
      {start && (
        <p>
          Tu perfil empezará desde cero. Elige la moneda que usarás para todas tus cuentas. Los datos se
          guardan en este dispositivo.
        </p>
      )}
      {field('name', 'Tu nombre', p?.name, 'Nombre o alias')}
      {start && (
        <div className="two">
          {amount('opening', 'Saldo actual')}
          {choice('currency', 'Moneda', currencies)}
        </div>
      )}
      {choice('job', 'Situación laboral', jobs, p?.job)}
      <div className="two">
        {amount('income', 'Ingresos al mes', p?.income, false)}
        {amount('needs', 'Gastos esenciales al mes', p?.needs, false)}
      </div>
      <p>
        Estos importes orientan el análisis y no crean movimientos. Si los dejas en blanco, usaremos los
        del mes en curso. Indica 0 si no tienes ingresos.
      </p>
      {!start && <p>Moneda del perfil · {d.profile.currency}</p>}
    </Form>
  )
}

export function TxForm({ t }: { t?: Tx }) {
  const { d, save, open, money, month, today, selectMonth, back } = useApp()
  const [kind, set] = useState<Tx['kind']>(t?.kind || 'expense')
  const [account, setAccount] = useState(t?.account ?? d.accounts[0].id)
  const name = d.accounts.find((a) => a.id === t?.account)?.name
  const loan = d.loans.find((l) => l.id === t?.loan)
  if (t && (t.loan || t.bill))
    return (
      <Modal title={t.name} close={back}>
        <div className="big">{money(t.amount)}</div>
        <p>
          {t.category} · {name} · {t.date.split('-').reverse().join('/')}
        </p>
        {loan && (
          <button className="outline wide" onClick={() => open({ kind: 'detail', loan })}>
            Ver préstamo <ChevronRight />
          </button>
        )}
        {t.kind !== 'deposit' && (
          <button
            className="remove wide"
            onClick={() =>
              open({
                kind: 'confirm',
                title: '¿Deshacer el pago?',
                label: 'Deshacer pago',
                text: 'El importe volverá a tu cuenta y el pago aparecerá otra vez como pendiente.',
                action: () => save(removeTx(d, t), 'Pago deshecho'),
              })
            }
          >
            Deshacer pago
          </button>
        )}
      </Modal>
    )
  return (
    <Form
      title={t ? 'Editar movimiento' : 'Añadir movimiento'}
      label={t ? 'Guardar cambios' : 'Guardar movimiento'}
      remove={t ? () => save(removeTx(d, t), 'Movimiento eliminado') : undefined}
      submit={(v) => {
        if (kind === 'transfer' && (!v.to || v.to === v.account))
          throw Error('Selecciona dos cuentas distintas.')
        const tx: Tx = {
          id: t?.id || uid(),
          name: checkName(v.name),
          account: v.account,
          date: v.date,
          amount: value(v.amount),
          kind,
          category: kind === 'transfer' ? 'Traspaso' : v.category,
          ...(kind === 'transfer' ? { to: v.to } : {}),
        }
        save({ ...d, txs: update(d.txs, tx) }, 'Movimiento guardado')
        selectMonth(tx.date.slice(0, 7))
      }}
    >
      <div className="segments">
        {(['expense', 'income', 'transfer'] as const).map((k, i) => (
          <button type="button" key={k} className={kind === k ? 'active' : ''} onClick={() => set(k)}>
            {['Gasto', 'Ingreso', 'Traspaso'][i]}
          </button>
        ))}
      </div>
      {amount('amount', 'Importe (' + d.profile.currency + ')', t?.amount)}
      {field(
        'name',
        'Concepto',
        t?.name,
        kind === 'expense' ? 'Ej. Supermercado' : kind === 'income' ? 'Ej. Nómina' : 'Ej. Ahorro',
      )}
      {kind !== 'transfer' && (
        <div key={kind}>
          {choice(
            'category',
            'Categoría',
            kind === 'expense' ? expenses : incomes,
            t?.kind === kind ? t.category : undefined,
          )}
        </div>
      )}
      <div className="two">
        <label>
          {kind === 'transfer' ? 'Origen' : 'Cuenta'}
          <select name="account" value={account} onChange={(e) => setAccount(e.target.value)}>
            {d.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        {date('date', 'Fecha', t?.date ?? (month === today.slice(0, 7) ? today : month + '-01'), today)}
      </div>
      {kind === 'transfer' &&
        (d.accounts.length > 1 ? (
          <label>
            Destino
            <select name="to" defaultValue={t?.to}>
              {d.accounts
                .filter((a) => a.id !== account)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </label>
        ) : (
          <button type="button" className="link" onClick={() => open({ kind: 'account' })}>
            Añade otra cuenta para transferir dinero <ChevronRight />
          </button>
        ))}
    </Form>
  )
}

export function AccountForm({ a }: { a?: Account }) {
  const { d, save } = useApp()
  const used =
    a &&
    [...d.txs, ...d.loans, ...d.bills].some((x) => x.account === a.id || ('to' in x && x.to === a.id))
  const current = a ? balance(d, a.id) : 0
  return (
    <Form
      title={a ? 'Editar cuenta' : 'Añadir cuenta'}
      remove={
        a && !used && d.accounts.length > 1
          ? () => save({ ...d, accounts: del(d.accounts, a) }, 'Cuenta eliminada')
          : undefined
      }
      submit={(v) => {
        if (
          d.accounts.some((x) => x.id !== a?.id && x.name.toLowerCase() === v.name.trim().toLowerCase())
        )
          throw Error('Ya tienes una cuenta con ese nombre.')
        const acc = {
          id: a?.id || uid(),
          name: checkName(v.name),
          opening: (a?.opening ?? 0) + cents(v.balance, true) - current,
        }
        save({ ...d, accounts: update(d.accounts, acc) })
      }}
    >
      {field('name', 'Nombre', a?.name, 'Ej. Ahorros')}
      {amount('balance', 'Saldo actual (' + d.profile.currency + ')', current)}
      <p>
        {a
          ? 'Corregir el saldo ajusta el importe inicial y conserva tus movimientos.'
          : 'Incluye el dinero que ya tienes hoy.'}{' '}
        {used ? 'Para eliminar esta cuenta, desvincula primero sus movimientos, préstamos y pagos.' : ''}
      </p>
    </Form>
  )
}

function terms(v: Fields, existing: boolean) {
  const principal = value(v.principal)
  const original = existing && v.original ? value(v.original) : principal
  if (original < principal) throw Error('El importe original debe ser igual o superior a la deuda.')
  const months = Number(v.months),
    rate = cents(v.rate) / 100
  if (!Number.isInteger(months) || months < 1 || months > 600 || rate > 100 || !v.first)
    throw Error('Revisa el plazo (1 a 600 meses), la fecha y el TIN (0 a 100 %).')
  const l: Loan = {
    id: 'preview',
    account: v.account,
    name: v.name,
    original,
    principal,
    months,
    rate,
    first: v.first,
  }
  if (plan(l).some((r) => r.amount > 99999999999) || principal < months)
    throw Error('Ajusta el importe o el plazo del préstamo.')
  return l
}
export function LoanForm({ l }: { l?: Loan }) {
  const { d, save, money, today } = useApp()
  const deposit = l && d.txs.find((t) => t.loan === l.id && t.kind === 'deposit')
  const paid = l ? loanInfo(l, d).paid : 0
  const [existing, setExisting] = useState(!!l)
  const [preview, setPreview] = useState<Loan | undefined>(l)
  const rows = preview ? plan(preview) : []
  const change = (e: React.FormEvent<HTMLDivElement>) => {
    const f = (e.target as HTMLInputElement).form!
    try {
      setPreview(terms(Object.fromEntries(new FormData(f)) as Fields, existing))
    } catch {
      setPreview(undefined)
    }
  }
  return (
    <Form
      title={l ? 'Editar préstamo' : 'Añadir préstamo'}
      label="Guardar préstamo"
      remove={
        l
          ? () => {
              const txs = d.txs
                .filter((t) => t.id !== deposit?.id)
                .map((t) => (t.loan === l.id ? { ...t, loan: undefined, due: undefined } : t))
              save({ ...d, loans: del(d.loans, l), txs }, 'Préstamo eliminado')
            }
          : undefined
      }
      warning={
        'Se conservarán los gastos ya pagados.' +
        (deposit
          ? ' Se retirará el abono inicial de ' + money(deposit.amount, true) + ' del saldo.'
          : '')
      }
      submit={(v) => {
        const loan: Loan = paid
          ? { ...l!, name: checkName(v.name), account: v.account }
          : { ...terms(v, existing), id: l?.id || uid(), name: checkName(v.name) }
        let txs = d.txs
        if (!l && v.credit === 'on' && !existing) {
          txs = [
            {
              kind: 'deposit',
              id: uid(),
              loan: loan.id,
              date: today,
              category: 'Financiación',
              amount: loan.principal,
              name: loan.name,
              account: loan.account,
            },
            ...txs,
          ]
        } else if (deposit)
          txs = txs.map((t) =>
            t.id === deposit.id
              ? { ...t, name: loan.name, amount: loan.principal, account: loan.account }
              : t,
          )
        save({ ...d, loans: update(d.loans, loan), txs }, 'Préstamo guardado')
      }}
    >
      {!l && (
        <div className="segments">
          {['Nuevo', 'Ya existente'].map((s, i) => (
            <button
              type="button"
              key={s}
              className={existing === !!i ? 'active' : ''}
              onClick={() => {
                setExisting(!!i)
                setPreview(undefined)
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {field('name', 'Nombre', l?.name, 'Ej. Coche')}
      {paid ? (
        <p>
          Las condiciones se conservan porque ya hay cuotas pagadas. Puedes cambiar el nombre y la cuenta
          de los próximos pagos.
        </p>
      ) : (
        <div className="form" key={String(existing)} onChange={change}>
          <div className={existing ? 'two' : ''}>
            {amount('principal', existing ? 'Capital pendiente' : 'Importe del préstamo', l?.principal)}
            {existing && amount('original', 'Importe original', l?.original, false)}
          </div>
          <div className="two">
            <label>
              TIN anual (%)
              <input
                name="rate"
                inputMode="decimal"
                defaultValue={l?.rate.toString().replace('.', ',') ?? '0'}
                required
              />
            </label>
            <label>
              {existing ? 'Meses restantes' : 'Plazo (meses)'}
              <input
                type="number"
                inputMode="numeric"
                name="months"
                min="1"
                max="600"
                defaultValue={l?.months ?? 12}
                required
              />
            </label>
          </div>
          {date('first', existing ? 'Próxima cuota' : 'Primera cuota', l?.first ?? shift(today, 1))}
          {rows.length > 0 && (
            <div className="notice">
              <div className="pair">
                <span>Cuota estimada</span>
                <b>{money(rows[0].amount, true)}</b>
              </div>
              <small>
                Intereses pendientes ·{' '}
                {money(
                  sum(rows, (r) => r.interest),
                  true,
                )}{' '}
                · Tipo fijo, sin comisiones.
              </small>
            </div>
          )}
        </div>
      )}
      <AccountField selected={l?.account} />
      {!existing && !l ? (
        <label className="inline">
          <input name="credit" type="checkbox" />
          Sumar el dinero recibido al saldo de esta cuenta
        </label>
      ) : deposit && !paid ? (
        <p>El importe pendiente y la cuenta también actualizan el abono inicial.</p>
      ) : (
        <p>El capital pendiente no se añade a tu saldo. Confirma los pagos conforme los realices.</p>
      )}
    </Form>
  )
}

export function BillForm({ b }: { b?: Bill }) {
  const { d, save, today } = useApp()
  const detach = () =>
    d.txs.map((t) => (t.bill === b?.id && t.bill ? { ...t, bill: undefined, due: undefined } : t))
  const count = b ? d.txs.filter((t) => t.bill === b.id).length : 0
  return (
    <Form
      title={b ? 'Editar pago' : 'Programar pago'}
      remove={
        b ? () => save({ ...d, bills: del(d.bills, b), txs: detach() }, 'Pago eliminado') : undefined
      }
      warning="Se eliminarán los próximos vencimientos. Los pagos realizados se conservarán."
      submit={(v) => {
        const bill: Bill = {
          id: b?.id ?? uid(),
          name: checkName(v.name),
          category: v.category as Bill['category'],
          monthly: v.repeat === 'Mensual',
          first: v.first,
          amount: value(v.amount),
          account: v.account,
        }
        save({ ...d, bills: update(d.bills, bill), txs: b ? detach() : d.txs }, 'Pago programado')
      }}
    >
      {field('name', 'Concepto', b?.name, 'Ej. Alquiler')}
      {amount('amount', 'Importe', b?.amount)}
      <div className="two">
        {date('first', 'Vencimiento', b ? shift(b.first, count) : today)}
        {choice('repeat', 'Frecuencia', ['Mensual', 'Una vez'], b && !b.monthly ? 'Una vez' : 'Mensual')}
      </div>
      {choice('category', 'Categoría', expenses, b?.category)}
      <AccountField selected={b?.account} />
      <p>
        El gasto se registrará cuando confirmes el pago.{' '}
        {count > 0 ? 'Al editar se inicia una nueva serie y se conservan los gastos anteriores.' : ''}
      </p>
    </Form>
  )
}

export function BudgetForm({ b }: { b?: Budget }) {
  const { d, save } = useApp()
  const available = expenses.filter((c) => !d.budgets.some((x) => x.category === c && x.id !== b?.id))
  return (
    <Form
      title={b ? 'Editar presupuesto' : 'Nuevo presupuesto'}
      remove={b ? () => save({ ...d, budgets: del(d.budgets, b) }, 'Presupuesto eliminado') : undefined}
      submit={(v) => {
        if (!v.category) throw Error('Todas las categorías ya tienen presupuesto.')
        const item: Budget = {
          id: b?.id || uid(),
          category: v.category as Budget['category'],
          limit: value(v.limit),
        }
        save({ ...d, budgets: update(d.budgets, item) })
      }}
    >
      {choice('category', 'Categoría', available, b?.category)}
      {amount('limit', 'Límite mensual', b?.limit)}
      <p>
        El mismo límite se aplica a cada mes. Solo se cuentan los gastos registrados en esa categoría.
      </p>
    </Form>
  )
}
export function GoalForm({ g }: { g?: Goal }) {
  const { d, save } = useApp()
  return (
    <Form
      title={g ? 'Editar meta' : 'Nueva meta'}
      remove={g ? () => save({ ...d, goals: del(d.goals, g) }, 'Meta eliminada') : undefined}
      submit={(v) => {
        const item: Goal = {
          id: g?.id || uid(),
          name: checkName(v.name),
          target: value(v.target),
          saved: cents(v.saved),
        }
        save({ ...d, goals: update(d.goals, item) })
      }}
    >
      {field('name', 'Nombre', g?.name, 'Ej. Fondo de emergencia')}
      {amount('target', 'Objetivo', g?.target)}
      {amount('saved', 'Total ahorrado', g?.saved ?? 0)}
      <p>Actualiza aquí lo que llevas ahorrado. Esta referencia no mueve dinero entre cuentas.</p>
    </Form>
  )
}
