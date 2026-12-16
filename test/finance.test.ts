import test from 'node:test'
import assert from 'node:assert/strict'
import {
  balance,
  blank,
  cents,
  demo,
  health,
  loanInfo,
  pay,
  plan,
  removeTx,
  schema,
  shift,
  sum,
  totals,
  upcoming,
  type Loan,
} from '../src/finance.ts'
const now = '2026-03-16'
const l: Loan = {
  id: 'a',
  name: 'Coche',
  original: 1500000,
  principal: 1000000,
  months: 36,
  first: '2024-01-31',
  rate: 5,
  account: 'b',
}
test('Saldo, ingresos y gastos en céntimos', () => {
  const d = demo(now)
  assert.equal(balance(d), 1248050)
  assert.equal(totals(d, '2026-03').income, 285000)
  assert.equal(totals(d, '2026-03').expense, 114275)
  assert.equal(cents('42,70'), 4270)
  assert.equal(cents('0.01'), 1)
  assert.throws(() => cents('0.001'))
  assert.throws(() => cents('-1'))
  assert.throws(() => cents('1e9'))
})
test('Financiación y traspasos se excluyen del flujo mensual', () => {
  const d = demo(now)
  const [a, b] = d.accounts
  const t = { ...d.txs[0], amount: 80000 }
  d.txs.push({ ...t, kind: 'transfer', to: b.id })
  assert.equal(balance(d), 1248050)
  assert.equal(balance(d, b.id), 930000)
  assert.equal(balance(d, a.id), 318050)
  d.txs.push({ ...t, kind: 'deposit' })
  assert.equal(balance(d), 1328050)
  assert.equal(totals(d, '2026-03').income, 285000)
  assert.equal(totals(d, '2026-03').expense, 114275)
})
test('Fin de mes en años bisiestos y ordinarios', () => {
  assert.equal(shift('2024-01-31', 1), '2024-02-29')
  assert.equal(shift('2024-01-31', 2), '2024-03-31')
  assert.equal(shift('2025-03-31', -1), '2025-02-28')
  assert.equal(shift('2025-12-31', 1), '2026-01-31')
})
test('Amortización exacta con y sin interés', () => {
  assert.equal(plan(l)[0].amount, 29971)
  for (const rate of [0, 0.01, 2.4, 6, 20, 45]) {
    const rows = plan({ ...l, rate })
    assert.equal(rows.at(-1)?.left, 0)
    assert.equal(
      sum(rows, (r) => r.capital),
      l.principal,
    )
    assert.equal(
      sum(rows, (r) => r.amount - r.interest),
      l.principal,
    )
    assert.ok(rows.every((r) => r.capital > 0))
  }
})
test('Pagar, evitar duplicado y deshacer una cuota', () => {
  const d = demo(now)
  const due = upcoming(d)[0]
  const paid = pay(d, due, now, due.account)
  assert.equal(balance(paid), balance(d) - due.amount)
  assert.equal(loanInfo(d.loans[0], paid).left, plan(d.loans[0])[0].left)
  assert.throws(() => pay(paid, due, now, due.account))
  assert.deepEqual(removeTx(paid, paid.txs[0]), d)
})
test('Los pagos únicos desaparecen y los mensuales conservan el día', () => {
  const d = demo(now)
  d.bills[0].monthly = false
  for (const b of d.bills) {
    const paid = pay(
      d,
      upcoming(d).find((x) => x.id === b.id)!,
      now,
      b.account,
    )
    assert.equal(
      upcoming(paid).find((x) => x.id === b.id)?.date,
      b.monthly ? shift(b.first, 1) : undefined,
    )
  }
})
test('El nivel de reserva cambia según la situación laboral. Sin datos no hay diagnóstico', () => {
  const d = blank({ ...demo().profile, income: null, needs: null }, 100000)
  assert.equal(health(d, now).hasData, false)
  d.profile.needs = 30000
  d.profile.income = 0
  assert.equal(health(d, now).hasData, true)
  assert.equal(health(d, now).target, 3)
  d.profile.job = 'En desempleo'
  assert.equal(health(d, now).target, 6)
  assert.equal(health(d, now).parts[0], 22)
})
test('Las copias incompletas o con cuentas inexistentes se rechazan', () => {
  const d = demo(now)
  assert.deepEqual(schema.parse(JSON.parse(JSON.stringify(d))), d)
  assert.equal(schema.safeParse({}).success, false)
  d.accounts.pop()
  d.txs[0].account = 'missing'
  assert.equal(schema.safeParse(d).success, false)
})
test('La demo conserva su resumen incluso al inicio de un mes', () => {
  const d = demo('2026-01-01')
  assert.equal(totals(d, '2026-01').expense, 114275)
  assert.equal(totals(d, '2026-01').income, 285000)
  assert.equal(balance(d), 1248050)
})
test('Al liquidar la última cuota se cierra la deuda y se puede deshacer', () => {
  let d = demo(now)
  const loan = d.loans[0]
  for (let n = 0; n < loan.months; n++) {
    const due = upcoming(d).find((x) => x.id === loan.id)!
    d = pay(d, due, due.date, due.account)
  }
  assert.equal(loanInfo(loan, d).left, 0)
  assert.ok(!upcoming(d).some((x) => x.id === loan.id))
  assert.throws(() => removeTx(d, d.txs[2]))
  d = removeTx(d, d.txs[0])
  assert.equal(loanInfo(loan, d).paid, loan.months - 1)
})
