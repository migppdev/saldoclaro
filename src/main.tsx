import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowLeftRight,
  Bell,
  CalendarDays,
  ChartPie,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  HandCoins,
  House,
  Info,
  Landmark,
  Plus,
  Search,
  SlidersHorizontal,
  Target,
  Wallet,
  CalendarClock,
  PiggyBank,
  Check,
  ShieldCheck,
} from 'lucide-react'
import {
  balance,
  expenses,
  health,
  loanInfo,
  schema,
  shift,
  sum,
  totals,
  upcoming,
  ymd,
  type Tx,
} from './finance.ts'
import {
  Context,
  useApp,
  key,
  demoKey,
  read,
  pages,
  type Page,
  type Dialog,
  type Store,
} from './store.ts'
import {
  AccountList,
  Avatar,
  CategoryIcon,
  DueList,
  Empty,
  Flow,
  Gauge,
  monthLabel,
  Progress,
  TxList,
  formatDay,
} from './ui.tsx'
import { Dialogs } from './dialogs.tsx'
import logo from './icon.svg?inline'
import './style.css'

const icons = [House, ArrowLeftRight, Wallet, Landmark, ChartPie]
const initial = read()
function App() {
  const [data, setData] = useState(initial)
  const { d, example } = data
  const [page, setPage] = useState<Page>('Inicio')
  const [today, setToday] = useState(ymd())
  const [month, setMonth] = useState(today.slice(0, 7))
  const [stack, setStack] = useState<Dialog[]>([])
  const [hidden, hide] = useState(() => {
    try {
      return localStorage.getItem(key + '.privacy') === '1'
    } catch {
      return false
    }
  })
  const [toast, setToast] = useState('')
  const [stale, setStale] = useState(false)
  const open = (a: Dialog) => setStack((s) => [...s, a])
  const back = () => setStack((s) => s.slice(0, -1))
  const go = (p: Page) => {
    setStack([])
    setPage(p)
    window.scrollTo(0, 0)
  }
  const notify = (s: string) => setToast(s)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    const update = () => {
      const newDate = ymd()
      if (newDate !== today) {
        setMonth((m) => (m === today.slice(0, 7) ? newDate.slice(0, 7) : m))
        setToday(newDate)
      }
    }
    const check = (e: StorageEvent) => {
      if (e.key === key || e.key === demoKey || e.key === null) setStale(true)
    }
    const t = setInterval(update, 30000)
    window.addEventListener('focus', update)
    window.addEventListener('storage', check)
    return () => {
      clearInterval(t)
      window.removeEventListener('focus', update)
      window.removeEventListener('storage', check)
    }
  }, [today])
  useEffect(() => {
    window.saldoBack = () => {
      if (stack.length) back()
      else if (page !== 'Inicio') go('Inicio')
      else return false
      return true
    }
    return () => {
      delete window.saldoBack
    }
  })
  const save: Store['save'] = (next, msg = 'Cambios guardados', personal = false) => {
    if (stale || data.error) {
      notify('Recarga la aplicación y revisa el almacenamiento antes de guardar.')
      return
    }
    const result = schema.safeParse(next)
    if (!result.success) throw Error('Revisa los nombres, fechas e importes del formulario.')
    const demo = example && !personal
    try {
      localStorage.setItem(demo ? demoKey : key, JSON.stringify(result.data))
    } catch {
      throw Error('No se pudo guardar. Comprueba el espacio y los permisos del navegador.')
    }
    setData({ example: demo, d: result.data, error: false })
    setStack([])
    if (personal) {
      go('Inicio')
      setMonth(today.slice(0, 7))
    }
    notify(msg + (demo ? ' · Demo' : ''))
  }
  const toggle = () => {
    try {
      localStorage.setItem(key + '.privacy', hidden ? '0' : '1')
    } catch {
      /* la sesión aún puede ocultar los importes */
    }
    hide(!hidden)
  }
  const fmt = new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: d.profile.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: 'always',
  })
  const money = (n: number, privateView = false) =>
    hidden && !privateView ? '•••••' : fmt.format(n / 100)
  const store: Store = {
    d,
    example,
    today,
    month,
    page,
    go,
    open,
    back,
    save,
    money,
    toggle,
    hidden,
    notify,
    activate: () => open({ kind: 'start' }),
    selectMonth: (m) => {
      setMonth(m)
      setStack([])
    },
  }
  const notices = upcoming(d).filter((x) => x.date <= shift(today, 1))
  const selectPage = (p: Page) => go(p)
  const nav = pages.map((p, i) => {
    const Icon = icons[i]
    return (
      <button
        key={p}
        className={(page === p ? 'on ' : '') + 'tab' + i}
        aria-current={page === p ? 'page' : undefined}
        onClick={() => selectPage(p)}
      >
        <Icon />
        {p}
      </button>
    )
  })
  const add = () => open({ kind: 'tx' })
  const hasMonth = page === 'Inicio' || page === 'Movimientos' || page === 'Planificación'
  return (
    <Context.Provider value={store}>
      <header className="top">
        <div className="shell">
          <button className="brand" onClick={() => go('Inicio')}>
            <img alt="" src={logo} />
            Saldo<span>Claro</span>
          </button>
          <nav aria-label="Secciones">{nav}</nav>
          <div className="tools">
            {example && (
              <button className="demo" onClick={store.activate}>
                Modo demo
              </button>
            )}
            <button
              className="iconbtn bell"
              aria-label="Avisos"
              onClick={() => open({ kind: 'alerts' })}
            >
              <Bell />
              {notices.length > 0 && <i />}
            </button>
            <button
              className="profile"
              aria-label="Perfil y ajustes"
              onClick={() => open({ kind: 'settings' })}
            >
              {example ? (
                <Avatar />
              ) : (
                <span className="avatar letter">{d.profile.name.slice(0, 1).toUpperCase()}</span>
              )}
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        <div className="pageHead">
          <h1>{page === 'Inicio' ? 'Resumen' : page}</h1>
          {hasMonth && (
            <button className="month" onClick={() => open({ kind: 'month' })}>
              <CalendarDays size={17} />
              {monthLabel(month)}
              <ChevronDown size={15} />
            </button>
          )}
          <button className="primary add" onClick={add}>
            <Plus />
            Añadir movimiento
          </button>
        </div>
        {(data.error || stale) && (
          <div className="warning" role="alert">
            {data.error
              ? 'No se pudieron leer tus datos. La demo es de solo lectura. Comprueba los permisos del navegador y conserva tus datos locales.'
              : 'Los datos cambiaron en otra pestaña.'}{' '}
            <button className="link" onClick={() => location.reload()}>
              Recargar
            </button>
          </div>
        )}
        {page === 'Inicio' ? (
          <Home />
        ) : page === 'Movimientos' ? (
          <Movements />
        ) : page === 'Préstamos' ? (
          <Loans />
        ) : page === 'Cuentas' ? (
          <Accounts />
        ) : (
          <Planning />
        )}
        <footer>
          <ShieldCheck size={16} />
          {example ? (
            <>
              Datos de ejemplo <button onClick={store.activate}>Empezar con mis datos</button>
            </>
          ) : (
            'Datos guardados en este dispositivo'
          )}
        </footer>
      </main>
      <nav className="mobileNav" aria-label="Navegación móvil">
        {nav.slice(0, 2)}
        <button className="fab" aria-label="Añadir movimiento" onClick={add}>
          <Plus />
        </button>
        {nav.slice(3)}
      </nav>
      {stack.map((dialog, i) => (
        <div key={i} hidden={i !== stack.length - 1}>
          <Dialogs dialog={dialog} />
        </div>
      ))}
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
        </div>
      )}
    </Context.Provider>
  )
}
function Home() {
  const { d, month, today, money, open, go, hidden, toggle } = useApp()
  const { income, expense, list } = totals(d, month)
  const dues = upcoming(d)
  const h = health(d, today)
  const total = money(balance(d))
  return (
    <div className="dashboard">
      <section className="hero">
        <div className="heroLabel">
          <button onClick={() => open({ kind: 'accounts' })}>
            Saldo total
            <ChevronDown size={17} />
          </button>
          <button
            className="iconbtn"
            aria-label={hidden ? 'Mostrar importes' : 'Ocultar importes'}
            onClick={toggle}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </button>
        </div>
        <div className={'balance ' + (total.length > 12 ? 'long' : '')}>{total}</div>
        <div className="flows">
          <Flow income amount={money(income)} />
          <div className="divider" />
          <Flow amount={money(expense)} />
        </div>
      </section>
      <button className="card health" onClick={() => open({ kind: 'health' })}>
        <div className="sectionHead">
          <h2>Salud financiera</h2>
          <Info size={18} />
        </div>
        <div className="healthDetail">
          <Gauge h={h} />
          <div className="rating">
            <strong
              className={
                !h.hasData ? 'gray' : h.score >= 75 ? 'mint' : h.score >= 40 ? 'yellow' : 'pink'
              }
            >
              {h.label}
            </strong>
            <span>
              Ver análisis <ArrowRight size={15} />
            </span>
          </div>
        </div>
      </button>
      <section className="card transactions">
        <div className="sectionHead">
          <h2>Últimos movimientos</h2>
          <button className="link" onClick={() => go('Movimientos')}>
            Ver todos <ArrowRight />
          </button>
        </div>
        {list.length ? (
          <TxList d={d} items={list.slice(0, 5)} money={money} open={(tx) => open({ kind: 'tx', tx })} />
        ) : (
          <Empty icon={ArrowLeftRight}>
            No hay movimientos en este mes.
            <button className="link" onClick={() => open({ kind: 'tx' })}>
              Añadir movimiento
            </button>
          </Empty>
        )}
      </section>
      <section className="card payments">
        <div className="sectionHead">
          <h2>Próximos pagos</h2>
          <button className="link" onClick={() => open({ kind: 'payments' })}>
            Ver todos <ArrowRight />
          </button>
        </div>
        {dues.length ? (
          <DueList items={dues.slice(0, 4)} money={money} open={(due) => open({ kind: 'due', due })} />
        ) : (
          <Empty icon={CalendarClock}>Sin pagos pendientes</Empty>
        )}
        <button className="outline addbill" onClick={() => open({ kind: 'bill' })}>
          <Plus size={18} />
          Programar pago
        </button>
      </section>
    </div>
  )
}

function Movements() {
  const { d, month, open, money } = useApp()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState('')
  const [acc, setAcc] = useState('')
  const [category, setCategory] = useState('')
  const [filters, setFilters] = useState(false)
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  const { list } = totals(d, month)
  const items = list.filter(
    (t) =>
      (!kind || t.kind === kind) &&
      (!acc || t.account === acc || t.to === acc) &&
      (!category || t.category === category) &&
      norm(t.name + ' ' + t.category).includes(norm(q.trim())),
  )
  const total = (kind: Tx['kind']) => money(sum(items, (t) => (t.kind === kind ? t.amount : 0)))
  return (
    <section className="card">
      <div className="search">
        <div>
          <Search size={19} />
          <input
            type="search"
            aria-label="Buscar movimientos"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar movimientos"
          />
        </div>
        <button
          className={'outline ' + (filters || kind || acc || category ? 'selected' : '')}
          onClick={() => setFilters(!filters)}
        >
          <SlidersHorizontal size={17} />
          Filtros
        </button>
      </div>
      {filters && (
        <div className="filters">
          <select aria-label="Tipo" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Todos los tipos</option>
            <option value="expense">Gastos</option>
            <option value="income">Ingresos</option>
            <option value="transfer">Traspasos</option>
            <option value="deposit">Financiación</option>
          </select>
          <select aria-label="Cuenta" value={acc} onChange={(e) => setAcc(e.target.value)}>
            <option value="">Todas las cuentas</option>
            {d.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select aria-label="Categoría" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Todas las categorías</option>
            {Array.from(new Set(d.txs.map((t) => t.category)))
              .sort()
              .map((c) => (
                <option key={c}>{c}</option>
              ))}
          </select>
          <button
            className="link"
            onClick={() => {
              setKind('')
              setCategory('')
              setAcc('')
              setQ('')
            }}
          >
            Limpiar
          </button>
        </div>
      )}
      <div className="strip">
        <span>
          Ingresos <b className="green">{total('income')}</b>
        </span>
        <span>
          Gastos <b>{total('expense')}</b>
        </span>
      </div>
      {items.length ? (
        <TxList d={d} money={money} items={items} open={(tx) => open({ kind: 'tx', tx })} />
      ) : (
        <Empty icon={Search}>No hay movimientos que coincidan este mes.</Empty>
      )}
    </section>
  )
}
function Accounts() {
  const { d, money, open } = useApp()
  const debt = sum(d.loans, (l) => loanInfo(l, d).left)
  return (
    <div className="columns">
      <section className="card">
        <h2>Mis cuentas</h2>
        <AccountList />
      </section>
      <section className="card">
        <h2>Patrimonio neto</h2>
        <div className="big">{money(balance(d) - debt)}</div>
        <div className="pair">
          <span>Saldo total</span>
          <b>{money(balance(d))}</b>
        </div>
        <div className="pair">
          <span>Deuda pendiente</span>
          <b>{money(debt)}</b>
        </div>
        <button className="outline wide" onClick={() => open({ kind: 'health' })}>
          Ver salud financiera <ArrowRight />
        </button>
      </section>
    </div>
  )
}
function Loans() {
  const { d, money, open } = useApp()
  const loans = d.loans.map((l) => ({ ...loanInfo(l, d), l }))
  return (
    <div className="columns">
      <section className="card">
        <div className="sectionHead">
          <h2>Mis préstamos</h2>
          <button className="link" onClick={() => open({ kind: 'loan' })}>
            <Plus />
            Añadir préstamo
          </button>
        </div>
        {loans.length ? (
          loans.map(({ l, left, next }) => (
            <button className="block" key={l.id} onClick={() => open({ kind: 'detail', loan: l })}>
              <div className="item">
                <CategoryIcon category="Préstamos" />
                <span className="maintext">
                  {l.name}
                  <small>{next ? 'Próxima cuota · ' + formatDay(next.date, false) : 'Completado'}</small>
                </span>
                <b>{money(left)}</b>
                <ChevronRight size={17} />
              </div>
              <Progress value={1 - left / l.original} />
              <small>{Math.round((1 - left / l.original) * 100)} % amortizado</small>
            </button>
          ))
        ) : (
          <Empty icon={HandCoins}>Registra un préstamo nuevo o uno que ya estás pagando.</Empty>
        )}
      </section>
      <section className="card">
        <h2>Deuda pendiente</h2>
        <div className="big">{money(sum(loans, (v) => v.left))}</div>
        <div className="pair">
          <span>Cuotas al mes</span>
          <b>{money(sum(loans, (v) => v.next?.amount ?? 0))}</b>
        </div>
        <button className="outline wide" onClick={() => open({ kind: 'payments' })}>
          Calendario de pagos <CalendarDays />
        </button>
      </section>
    </div>
  )
}
function Planning() {
  const { d, money, month, open } = useApp()
  const { list, expense } = totals(d, month)
  const breakdown = expenses
    .map((c) => ({
      c,
      value: sum(list, (t) => (t.category === c && t.kind === 'expense' ? t.amount : 0)),
    }))
    .filter((b) => b.value > 0)
    .sort((a, b) => b.value - a.value)
  return (
    <div className="columns">
      <div className="group">
        <section className="card">
          <div className="sectionHead">
            <h2>Presupuestos</h2>
            <button className="link" onClick={() => open({ kind: 'budget' })}>
              <Plus />
              Añadir
            </button>
          </div>
          {d.budgets.length ? (
            d.budgets.map((b) => {
              const spent = breakdown.find((x) => x.c === b.category)?.value ?? 0
              return (
                <button className="block" key={b.id} onClick={() => open({ kind: 'budget', budget: b })}>
                  <div className="pair">
                    <b>{b.category}</b>
                    <span>
                      {money(spent)} / {money(b.limit)}
                    </span>
                  </div>
                  <Progress value={spent / b.limit} />
                  <small className={spent > b.limit ? 'red' : ''}>
                    {spent > b.limit ? 'Exceso de ' : 'Disponible '}
                    {money(Math.abs(b.limit - spent))}
                  </small>
                </button>
              )
            })
          ) : (
            <Empty icon={Target}>Define límites mensuales para tus gastos.</Empty>
          )}
        </section>
        <section className="card">
          <div className="sectionHead">
            <h2>Metas de ahorro</h2>
            <button className="link" onClick={() => open({ kind: 'goal' })}>
              <Plus />
              Añadir
            </button>
          </div>
          {d.goals.length ? (
            d.goals.map((g) => (
              <button className="block" key={g.id} onClick={() => open({ kind: 'goal', goal: g })}>
                <div className="pair">
                  <b>{g.name}</b>
                  <span>{Math.round((g.saved / g.target) * 100)} %</span>
                </div>
                <Progress value={Math.min(1, g.saved / g.target)} />
                <small>
                  {money(g.saved)} de {money(g.target)}
                </small>
              </button>
            ))
          ) : (
            <Empty icon={PiggyBank}>Crea tu primera meta de ahorro.</Empty>
          )}
        </section>
      </div>
      <div className="group">
        <section className="card">
          <div className="sectionHead">
            <h2>Gasto por categoría</h2>
          </div>
          {breakdown.length ? (
            breakdown.map(({ c, value }) => (
              <div className="item" key={c}>
                <CategoryIcon category={c} />
                <span className="maintext">
                  {c}
                  <small>{Math.round((value / expense) * 100)} %</small>
                </span>
                <b>{money(value)}</b>
              </div>
            ))
          ) : (
            <Empty icon={ChartPie}>Sin gastos este mes.</Empty>
          )}
        </section>
        <button className="card item" onClick={() => open({ kind: 'payments' })}>
          <CalendarClock />
          <span className="maintext">Pagos programados</span>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
