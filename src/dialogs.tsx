import { useState } from 'react'
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  HeartPulse,
  Landmark,
  Plus,
  RefreshCcw,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react'
import { demo, health, loanInfo, pay, shift, sum, upcoming, type Due, type Loan } from './finance.ts'
import { useApp, type Dialog } from './store.ts'
import { AccountList, DueList, Empty, formatDay, Gauge, Modal, monthLabel, Progress } from './ui.tsx'
import {
  AccountField,
  AccountForm,
  BillForm,
  BudgetForm,
  Form,
  GoalForm,
  LoanForm,
  ProfileForm,
  TxForm,
} from './forms.tsx'
import { encrypt, decrypt } from './backup.ts'
import licenses from '../THIRD_PARTY.txt?raw'

export function Dialogs({ dialog: a }: { dialog: Dialog }) {
  const { d, example, today, month, selectMonth, open, back, money, save, go, activate } = useApp()
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const [err, setErr] = useState('')
  switch (a.kind) {
    case 'tx':
      return <TxForm t={a.tx} />
    case 'loan':
      return <LoanForm l={a.loan} />
    case 'detail':
      return <LoanDetail l={a.loan!} />
    case 'bill':
      return <BillForm b={a.bill} />
    case 'goal':
      return <GoalForm g={a.goal} />
    case 'budget':
      return <BudgetForm b={a.budget} />
    case 'account':
      return <AccountForm a={a.account} />
    case 'profile':
    case 'start':
      return <ProfileForm start={a.kind === 'start'} />
    case 'accounts':
      return (
        <Modal title="Mis cuentas" close={back}>
          <AccountList />
          <button className="link wide" onClick={() => go('Cuentas')}>
            Ver patrimonio neto <ArrowRight />
          </button>
        </Modal>
      )
    case 'due':
      return <PayDialog due={a.due} />
    case 'confirm':
      return (
        <Modal title={a.title} close={back}>
          <p>{a.text}</p>
          {err && (
            <p className="warning" role="alert">
              {err}
            </p>
          )}
          <div className="two spaced">
            <button className="outline" onClick={back}>
              Cancelar
            </button>
            <button
              className="primary danger"
              onClick={() => {
                try {
                  a.action()
                } catch (e) {
                  setErr((e as Error).message)
                }
              }}
            >
              {a.label || 'Eliminar'}
            </button>
          </div>
        </Modal>
      )
    case 'month':
      return (
        <Modal title="Seleccionar mes" close={back}>
          <div className="year">
            <button
              className="iconbtn"
              aria-label="Año anterior"
              disabled={year <= 1900}
              onClick={() => setYear(year - 1)}
            >
              <ChevronLeft />
            </button>
            <b>{year}</b>
            <button
              className="iconbtn"
              aria-label="Año siguiente"
              disabled={year >= Number(today.slice(0, 4))}
              onClick={() => setYear(year + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="months">
            {Array.from({ length: 12 }, (_, i) => {
              const m = year + '-' + String(i + 1).padStart(2, '0')
              return (
                <button
                  key={m}
                  className={month === m ? 'selected' : ''}
                  disabled={m > today.slice(0, 7)}
                  onClick={() => selectMonth(m)}
                >
                  {monthLabel(m).split(' ')[0]}
                </button>
              )
            })}
          </div>
          <button className="link wide" onClick={() => selectMonth(today.slice(0, 7))}>
            Mes actual
          </button>
          <p>
            El mes filtra ingresos, gastos, movimientos y presupuestos. El saldo, la salud financiera y
            los próximos pagos siempre están al día.
          </p>
        </Modal>
      )
    case 'settings':
      return (
        <Modal title="Perfil y ajustes" close={back}>
          {example && (
            <div className="notice">
              <b>Estás en modo demo</b>
              <p>Explora la aplicación con datos de ejemplo. Tu perfil empezará desde cero.</p>
              <button className="primary wide" onClick={activate}>
                Empezar con mis datos
              </button>
            </div>
          )}
          <button className="item" onClick={() => open({ kind: 'profile' })}>
            <UserRound />
            <span className="maintext">
              {d.profile.name}
              <small>
                {d.profile.job} · {d.profile.currency}
              </small>
            </span>
            <ChevronRight />
          </button>
          <button className="item" onClick={() => go('Cuentas')}>
            <Wallet />
            <span className="maintext">Cuentas y patrimonio</span>
            <ChevronRight />
          </button>
          <button className="item" onClick={() => open({ kind: 'health' })}>
            <HeartPulse />
            <span className="maintext">Salud financiera</span>
            <ChevronRight />
          </button>
          <button className="item" onClick={() => open({ kind: 'payments' })}>
            <CalendarClock />
            <span className="maintext">Pagos programados</span>
            <ChevronRight />
          </button>
          <button className="item" onClick={() => open({ kind: 'backup' })}>
            <ShieldCheck />
            <span className="maintext">
              Copia de seguridad<small>Exportar o restaurar datos</small>
            </span>
            <ChevronRight />
          </button>
          {example && (
            <button
              className="item"
              onClick={() =>
                open({
                  kind: 'confirm',
                  title: '¿Restablecer la demo?',
                  text: 'Se reemplazarán tus cambios en el ejemplo por los datos iniciales.',
                  action: () => save(demo(), 'Ejemplo restaurado'),
                  label: 'Restablecer',
                })
              }
            >
              <RefreshCcw />
              <span className="maintext">Restablecer ejemplo</span>
              <ChevronRight />
            </button>
          )}
          <p className="spaced">
            SaldoClaro 1.0.0 · Tus datos se guardan en este dispositivo. Borrar el almacenamiento de la
            app o del navegador puede eliminarlos.
          </p>
          <details>
            <summary>Licencias de terceros</summary>
            <pre>{licenses}</pre>
          </details>
        </Modal>
      )
    case 'alerts':
    case 'payments': {
      const alerts = a.kind === 'alerts'
      const items = upcoming(d).filter((x) => !alerts || x.date <= shift(today, 1))
      const ended = d.bills.filter((b) => !b.monthly && d.txs.some((t) => t.bill === b.id))
      return (
        <Modal title={alerts ? 'Avisos' : 'Pagos programados'} close={back}>
          <p>
            {alerts
              ? 'Vencimientos pendientes de aquí a un mes.'
              : 'Se muestra el siguiente vencimiento de cada pago. Tócalo para registrarlo o editarlo.'}
          </p>
          {items.length ? (
            <DueList items={items} money={money} open={(due) => open({ kind: 'due', due })} />
          ) : (
            <Empty icon={Check}>Todo al día</Empty>
          )}
          {alerts ? (
            <button className="outline wide" onClick={() => open({ kind: 'payments' })}>
              Ver todos los pagos <ArrowRight />
            </button>
          ) : (
            <>
              <button className="primary wide" onClick={() => open({ kind: 'bill' })}>
                <Plus />
                Programar pago
              </button>
              <button className="outline wide" onClick={() => open({ kind: 'loan' })}>
                <Landmark />
                Añadir préstamo
              </button>
              {ended.length > 0 && (
                <details>
                  <summary>Pagos únicos realizados</summary>
                  {ended.map((b) => (
                    <div className="pair" key={b.id}>
                      <span>{b.name}</span>
                      <b>{money(b.amount)}</b>
                    </div>
                  ))}
                </details>
              )}
            </>
          )}
        </Modal>
      )
    }
    case 'health':
      return <HealthDetail />
    case 'backup':
      return <Backup />
  }
  return null
}

function HealthDetail() {
  const { d, today, open, back, money } = useApp()
  const h = health(d, today)
  return (
    <Modal title="Salud financiera" close={back}>
      <div className="healthSummary">
        <Gauge h={h} />
        <b>{h.label}</b>
      </div>
      <div className="notice">{h.tip}</div>
      {h.hasData && (
        <>
          {['Reserva de emergencia', 'Margen mensual', 'Cuotas sobre ingresos'].map((name, i) => (
            <div className="metric" key={name}>
              <div className="pair">
                <b>{name}</b>
                <span>
                  {h.parts[i]} / {i ? 30 : 40} puntos
                </span>
              </div>
              <Progress value={h.parts[i] / (i ? 30 : 40)} />
              <small>
                {
                  [
                    h.cover.toFixed(1).replace('.', ',') +
                      ' de ' +
                      h.target +
                      ' meses recomendados · ' +
                      d.profile.job,
                    h.monthly
                      ? Math.round(h.margin * 100) + ' % de tus ingresos · Objetivo del 25 %'
                      : 'Sin ingresos registrados',
                    h.monthly
                      ? Math.round(h.debt * 100) + ' % destinado a préstamos'
                      : money(h.dues) + ' en cuotas',
                  ][i]
                }
              </small>
            </div>
          ))}
        </>
      )}
      <details>
        <summary>¿Cómo se calcula?</summary>
        <p>
          Es una orientación para planificar, sin valor de evaluación crediticia. Se usan tus ingresos
          mensuales ({money(h.monthly)}) y tus gastos esenciales ({money(h.cost)}). Si faltan, se toman
          los movimientos de este mes.
        </p>
        <p>
          Dividimos el saldo por los gastos esenciales. La reserva suma hasta 40 puntos al cubrir 3 meses
          para empleados y jubilados, o 6 para las demás situaciones.
        </p>
        <p>
          El margen resta de tus ingresos el mayor entre gastos esenciales y gastos registrados este mes.
          Suma de 0 a 30 puntos al pasar del 0 al 25 % de margen. Las cuotas suman 30 puntos sin deuda y
          bajan a 0 al alcanzar el 50 % de los ingresos. Sin ingresos, el margen aporta 0 y solo puntúa
          la deuda si no hay cuotas.
        </p>
      </details>
      <button className="outline wide" onClick={() => open({ kind: 'profile' })}>
        Editar perfil financiero <ArrowRight />
      </button>
    </Modal>
  )
}
function LoanDetail({ l }: { l: Loan }) {
  const { d, back, open, money } = useApp()
  const { paid, rows, left, next } = loanInfo(l, d)
  const due = upcoming(d).find((x) => x.id === l.id)
  return (
    <Modal title={l.name} close={back}>
      <small>Capital pendiente</small>
      <div className="big">{money(left)}</div>
      <Progress value={1 - left / l.original} />
      <div className="pair">
        <span>Importe original</span>
        <b>{money(l.original)}</b>
      </div>
      <div className="pair">
        <span>TIN anual</span>
        <b>{l.rate.toLocaleString('es-ES')} %</b>
      </div>
      <div className="pair">
        <span>Cuotas pendientes</span>
        <b>{rows.length - paid}</b>
      </div>
      <div className="pair">
        <span>Intereses pendientes</span>
        <b>{money(sum(rows.slice(paid), (r) => r.interest))}</b>
      </div>
      {next && due ? (
        <button className="primary wide" onClick={() => open({ kind: 'due', due })}>
          Registrar cuota · {money(next.amount)}
        </button>
      ) : (
        <p>Préstamo completado</p>
      )}
      <button className="outline wide" onClick={() => open({ kind: 'loan', loan: l })}>
        Editar préstamo
      </button>
      <details>
        <summary>Tabla de amortización</summary>
        <p>
          Cuota fija mensual estimada. No incluye comisiones ni seguros. El último pago ajusta el
          redondeo.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {['Fecha', 'Capital', 'Interés', 'Cuota', 'Pendiente'].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.date} className={i < paid ? 'green' : ''}>
                  <td>
                    {i < paid ? '✓ ' : ''}
                    {r.date.split('-').reverse().join('/')}
                  </td>
                  <td>{money(r.capital)}</td>
                  <td>{money(r.interest)}</td>
                  <td>{money(r.amount)}</td>
                  <td>{money(r.left)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Modal>
  )
}
function PayDialog({ due }: { due: Due }) {
  const { d, today, open, money, save } = useApp()
  const loan = d.loans.find((l) => l.id === due.id)
  const bill = d.bills.find((b) => b.id === due.id)
  return (
    <Form
      title={due.name}
      label="Confirmar pago"
      submit={(v) => save(pay(d, due, v.date, v.account), 'Pago registrado')}
    >
      <div className="notice">
        <div className="pair">
          <span>Vencimiento · {formatDay(due.date, false)}</span>
          <b>{money(due.amount, true)}</b>
        </div>
        <p>
          Al confirmar, el importe se descontará de la cuenta seleccionada. No se envía dinero al banco.
        </p>
      </div>
      <AccountField selected={due.account} />
      <label>
        Fecha de pago
        <input type="date" name="date" defaultValue={today} min="1900-01-01" max={today} required />
      </label>
      {loan ? (
        <button type="button" className="link" onClick={() => open({ kind: 'detail', loan })}>
          Ver préstamo <ArrowRight />
        </button>
      ) : (
        <button type="button" className="link" onClick={() => open({ kind: 'bill', bill })}>
          Editar pago <ArrowRight />
        </button>
      )}
    </Form>
  )
}

function Backup() {
  const { back, d, open, save, today } = useApp()
  const [password, setPassword] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function run(restore: boolean) {
    setError('')
    setBusy(true)
    try {
      if (restore && file) {
        if (file.size > 16000000) throw Error('Archivo demasiado grande.')
        const next = await decrypt(await file.text(), password)
        open({
          kind: 'confirm',
          title: '¿Restaurar esta copia?',
          text:
            'El perfil de ' +
            next.profile.name +
            ' sustituirá todos tus datos actuales en este dispositivo. No se fusionarán los movimientos.',
          label: 'Restaurar',
          action: () => save(next, 'Copia restaurada', true),
        })
      } else {
        const data = await encrypt(d, password)
        if (window.SaldoAndroid) window.SaldoAndroid.save(data)
        else {
          const a = document.createElement('a')
          a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
          a.download = 'SaldoClaro-' + today + '.backup.json'
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        }
      }
    } catch (e) {
      setError(
        restore ? 'No se pudo leer la copia. Revisa el archivo y la contraseña.' : (e as Error).message,
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Copia de seguridad" close={back}>
      <div className="form">
        <p>
          Las copias se cifran con tu contraseña. Guárdala en un lugar seguro. No se puede recuperar si
          la olvidas.
        </p>
        <label>
          Contraseña de la copia
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            placeholder="Mínimo 8 caracteres"
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button className="primary" disabled={busy || password.length < 8} onClick={() => run(false)}>
          <Download />
          Exportar copia cifrada
        </button>
        <label>
          Restaurar desde un archivo
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <button
          className="outline"
          disabled={!file || busy || password.length < 8}
          onClick={() => run(true)}
        >
          <FileUp />
          Restaurar copia
        </button>
        {error && (
          <div className="warning" role="alert">
            {error}
          </div>
        )}
      </div>
    </Modal>
  )
}
