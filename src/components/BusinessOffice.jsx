import React, { useCallback, useEffect, useState } from 'react'
import { api, download, token } from '../officeApi'
import './businessOffice.css'

const money = (paise = 0) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100)
const human = (s = '') => s.replaceAll('_', ' ')
const initial = { customer_name: '', customer_email: '', business_name: '', contact_email: '', brief: '', price: '5000', deposit: '2500', due_date: '' }
const portalToken = () => new URLSearchParams(window.location.hash.slice(1)).get('customer')

export default function BusinessOffice({ onWorld }) {
  const customer = portalToken()
  const [signedIn, setSignedIn] = useState(!!token())
  const [secret, setSecret] = useState('')
  const [state, setState] = useState(null)
  const [selected, setSelected] = useState('')
  const [form, setForm] = useState(initial)
  const [portal, setPortal] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [review, setReview] = useState({ notes: '', preview_url: '', browser_checked: false, rights_confirmed: false })
  const [revision, setRevision] = useState('')
  const [delivery, setDelivery] = useState('')
  const [cost, setCost] = useState('0')
  const [paymentId, setPaymentId] = useState('')
  const [providerOrder, setProviderOrder] = useState('')
  const refresh = useCallback(async () => {
    const data = await api(customer ? `/api/public/orders/${customer}` : '/api/office')
    setState(data)
  }, [customer])
  useEffect(() => {
    if (!signedIn && !customer) return
    refresh().catch(e => setError(e.message))
    const timer = setInterval(() => { if (!document.hidden) refresh().catch(e => setError(e.message)) }, 4000)
    return () => clearInterval(timer)
  }, [refresh, signedIn, customer])
  const act = async (fn) => {
    setBusy(true); setError(''); setNotice('')
    try { await fn(); await refresh() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const login = async e => {
    e.preventDefault(); sessionStorage.setItem('office.admin', secret)
    setBusy(true); setError('')
    try { await refresh(); setSignedIn(true); setSecret('') } catch(e) { sessionStorage.removeItem('office.admin'); setError(e.message) } finally { setBusy(false) }
  }
  const create = e => {
    e.preventDefault()
    act(async () => {
      const { price, deposit, ...details } = form
      const data = await api('/api/office/orders', { ...details, price_paise: Math.round(Number(price)*100), deposit_paise: Math.round(Number(deposit)*100) })
      setSelected(data.order.id); setForm(initial)
      const url = new URL(window.location.href); url.hash = `customer=${data.portal_token}`
      setPortal(url.href); setNotice('Order created. Save the private customer link now; it is only shown once.')
    })
  }
  const order = customer ? state?.order : state?.orders.find(o => o.id === selected) || state?.orders[0]
  const path = order ? `/api/office/orders/${order.id}` : ''
  useEffect(() => { setCost(String((order?.cost_paise || 0)/100)) }, [order?.id, order?.cost_paise])
  const pay = () => act(async () => {
    const checkout = await api(`/api/public/orders/${customer}/checkout`, {})
    if (!window.Razorpay) await new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = resolve; script.onerror = () => { script.remove(); reject(new Error('Checkout could not load')) }; document.head.appendChild(script)
    })
    const gateway = new window.Razorpay({ ...checkout, description: 'Landing page service', prefill: { name: order.customer_name, email: order.customer_email },
      handler: response => act(async () => { await api(`/api/public/orders/${customer}/verify`, response); setNotice('Provider captured payment verified.') }),
    })
    gateway.on('payment.failed', () => setError('Payment failed. Retry checkout or ask the owner to reconcile.'))
    gateway.open()
  })
  const outputView = output => output?.kind === 'files'
    ? Object.entries(output.files).map(([name, content]) => <details key={name}><summary>{name}</summary><pre>{content}</pre></details>)
    : <pre>{JSON.stringify(output, null, 2)}</pre>
  return <main className="business-office">
    <header className="bo-top"><div><span className="bo-kicker">VEDAVERSE / OPERATIONS</span><h1>{customer ? 'Your project portal' : 'An office that ships.'}</h1><p>{customer ? 'Approve your quote, track progress and receive your files.' : 'Customer orders, accountable staff and verified collections.'}</p></div>
      {!customer && signedIn && <div className="bo-actions"><button onClick={onWorld}>3D office</button><button onClick={() => { sessionStorage.removeItem('office.admin'); setSignedIn(false); setState(null) }}>Lock office</button></div>}
    </header>
    {error && <div role="alert" className="bo-alert">{error}</div>}{notice && <div role="status" className="bo-notice">{notice}</div>}
    {!customer && !signedIn ? <form className="bo-card bo-login" onSubmit={login}><h2>Owner access</h2><p>Enter the OFFICE_ADMIN_TOKEN configured on your backend. Customer links open without owner access.</p><label>Office access token<input type="password" required minLength={24} value={secret} onChange={e => setSecret(e.target.value)} autoComplete="current-password" /></label><button className="bo-primary" disabled={busy}>Unlock office</button></form> : <>
      {state && <div className="bo-mode"><strong>{state.readiness.payment_mode === 'live' ? 'LIVE PAYMENTS' : 'TEST MODE · no real earnings'}</strong><span>{state.readiness.message}</span><button disabled={busy} onClick={() => act(async () => {})}>Refresh</button></div>}
      {!customer && state && <>
        <section className="bo-stats" aria-label="Live collections">
          {[['Live collected', state.stats.gross_paise], ['Refunds', state.stats.refund_paise], ['Recorded costs', state.stats.cost_paise], ['Contribution after costs', state.stats.contribution_paise]].map(([label, value]) => <div className="bo-card" key={label}><span>{label}</span><strong>{money(value)}</strong></div>)}
        </section>
        <p className="bo-muted">One-time service orders. MRR is ₹0. Contribution excludes unrecorded fees, taxes and costs. Staff workers generate real files and evidence using a defined workflow; customer copy and final quality need owner review.</p>
        <section className="bo-staff">{state.staff.map(s => { const active = state.orders.flatMap(o => o.tasks.filter(t => t.agent_id === s.agent_id && t.status === 'running')); const completed = state.orders.flatMap(o => o.tasks.filter(t => t.agent_id === s.agent_id && t.status === 'done')).length; return <div className="bo-card" key={s.agent_id}><strong>{s.name}</strong><span>{s.role}</span><small>{active.length ? 'Working' : `${completed} outputs saved`}</small></div> })}</section>
        <details className="bo-card bo-create"><summary>+ New customer order</summary><form onSubmit={create} className="bo-form">
          {['customer_name', 'customer_email', 'business_name', 'contact_email', 'due_date', 'price', 'deposit'].map(field => <label key={field}>{({price:'Total price (₹)', deposit:'Advance (₹)',contact_email:'Public business contact email'})[field] || human(field)}<input required={field !== 'due_date'} type={field.includes('email') ? 'email' : field === 'due_date' ? 'date' : ['price','deposit'].includes(field) ? 'number' : 'text'} min={['price','deposit'].includes(field) ? '1' : undefined} step={['price','deposit'].includes(field) ? '0.01' : undefined} value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} /></label>)}
          <label className="bo-wide">Customer-approved business copy / brief<textarea required minLength={20} maxLength={6000} value={form.brief} onChange={e => setForm({ ...form, brief:e.target.value })}/></label>
          <p className="bo-muted bo-wide">Scope: one responsive static page, email enquiry CTA and source ZIP. Enquiries open the visitor's email app. Hosting is deployed and checked by the owner.</p><button className="bo-primary" disabled={busy}>Create quote & private link</button>
        </form></details>
        {portal && <div className="bo-notice"><label>Private customer link — anyone with this link can access this order<input readOnly value={portal} onFocus={e => e.target.select()} /></label><button onClick={() => navigator.clipboard.writeText(portal).then(() => setNotice('Customer link copied.')).catch(() => setError('Select and copy the link manually.'))}>Copy link</button></div>}
      </>}
      <section className={`bo-workspace ${customer ? 'bo-single' : ''}`}>
        {!customer && <aside className="bo-card"><h2>Orders <span>{state?.orders.length || 0}</span></h2>{!state?.orders.length && <p className="bo-muted">Create a customer quote to begin.</p>}{state?.orders.map(o => <button className={`bo-order ${order?.id === o.id ? 'bo-selected' : ''}`} key={o.id} onClick={() => {setSelected(o.id); setReview({ notes:'',preview_url:'',browser_checked:false,rights_confirmed:false }); setRevision(''); setDelivery(''); setCost(String(o.cost_paise / 100))}}><strong>{o.business_name}</strong><span>{human(o.status)}</span><small>{money(o.price_paise)} · {money(o.paid_paise)} {o.payment_mode === 'test' ? 'test paid' : 'paid'}</small></button>)}</aside>}
        {order && <article className="bo-card bo-detail"><div className="bo-title"><div><span className="bo-kicker">ORDER {order.id.slice(0,8)}</span><h2>{order.business_name}</h2></div><span className="bo-badge">{human(order.status)}</span></div><p>{order.brief}</p>
          <div className="bo-numbers"><span>Total <strong>{money(order.price_paise)}</strong></span><span>Advance <strong>{money(order.deposit_paise)}</strong></span><span>{order.payment_mode === 'test' ? 'Test paid' : 'Verified paid'} <strong>{money(order.paid_paise)}</strong></span><span>Outstanding <strong>{money(order.balance_paise)}</strong></span></div>
          <p className="bo-muted">One responsive static landing page, email enquiry CTA and HTML source. Due: {order.due_date || 'To be agreed'}. Custom backends and hosted forms are outside this quote.</p>
          {customer ? <>
            {!order.accepted_at && <button className="bo-primary" disabled={busy} onClick={() => act(() => api(`/api/public/orders/${customer}/accept`, {}))}>Accept scope & quote</button>}
            {order.accepted_at && order.balance_paise > 0 && <button className="bo-primary" disabled={busy || !state.readiness.payments_enabled || (order.paid_paise >= order.deposit_paise && !order.qa_approved)} onClick={pay}>{order.payment_mode === 'test' ? 'Open test checkout' : 'Pay securely'} · {money(order.paid_paise < order.deposit_paise ? order.deposit_paise-order.paid_paise : order.balance_paise)}</button>}
            {order.preview_url && <p><a href={order.preview_url} target="_blank" rel="noopener noreferrer">View project preview ↗</a></p>}
            {order.delivery_url && <p><a href={order.delivery_url} target="_blank" rel="noopener noreferrer">Open delivered website ↗</a></p>}
            {['delivered','completed'].includes(order.status) && <button disabled={busy || order.balance_paise > 0} onClick={() => act(() => download(`/api/public/orders/${customer}/download`))}>Download project ZIP</button>}
            {order.status === 'delivered' && <button disabled={busy} onClick={() => act(() => api(`/api/public/orders/${customer}/complete`, {}))}>Accept delivered work</button>}
            <p className="bo-muted">{order.paid_paise >= order.deposit_paise && !order.qa_approved ? 'Staff work is underway. Balance payment opens after owner quality approval.' : 'Payments and refunds are verified with the payment provider.'}</p>
          </> : <>
            <div className="bo-actions"><button className="bo-primary" disabled={busy || !order.accepted_at || order.paid_paise < order.deposit_paise || !order.tasks.some(t => ['queued','failed'].includes(t.status))} onClick={() => act(() => api(`${path}/work`, {}))}>Run assigned team</button><button disabled={busy || !order.accepted_at || order.paid_paise < order.deposit_paise || !order.tasks.some(t => ['queued','failed'].includes(t.status))} onClick={() => act(() => api(`${path}/run`, {}))}>Run next assigned staff task</button><button disabled={busy || !order.tasks[3].output} onClick={() => act(() => download(`${path}/download`))}>Download build for review</button>{order.tasks.some(t => t.status === 'running') && <button disabled={busy} onClick={() => act(() => api(`${path}/recover`, {}))}>Recover interrupted task</button>}</div>
            <div className="bo-actions bo-section"><button disabled={busy} onClick={() => act(() => api(`${path}/toggle`, {}))}>{order.automation_paused ? 'Resume assigned staff' : 'Pause assigned staff'}</button><button disabled={busy} onClick={() => act(async () => { const data = await api(`${path}/customer-link`, {}); const url = new URL(window.location.href); url.hash = `customer=${data.portal_token}`; setPortal(url.href); setNotice('New customer link created. Previous link is now revoked.') })}>Replace customer link</button><span className="bo-muted">{order.automation_paused ? 'Automation paused' : 'Staff work automatically after a verified advance'}</span></div><section className="bo-tasks">{order.tasks.map((t, i) => <details className="bo-task" key={t.agent_id}><summary><span className="bo-step">{i+1}</span><span><strong>{t.name} / {t.title}</strong><small>{human(t.status)}{t.completed_at ? ` · ${new Date(t.completed_at).toLocaleString()}` : ''}</small></span></summary>{t.output ? outputView(t.output) : <p className="bo-muted">{t.error || 'Waiting for verified advance and preceding task output.'}</p>}</details>)}</section>
            {['awaiting_qa','ready_for_delivery','needs_revision'].includes(order.status) && <section className="bo-section"><h3>Owner quality review</h3><label>Deployed preview URL<input type="url" value={review.preview_url} onChange={e => setReview({...review,preview_url:e.target.value})} placeholder="https://your-preview.example" /></label><label>Review notes<textarea value={review.notes} onChange={e => setReview({...review,notes:e.target.value})} placeholder="Describe what you tested and any revisions" /></label>{[['browser_checked','I tested desktop, mobile, keyboard access and the enquiry CTA'],['rights_confirmed','Business copy and assets are approved for use']].map(([key,label]) => <label className="bo-check" key={key}><input type="checkbox" checked={review[key]} onChange={e => setReview({...review,[key]:e.target.checked})} />{label}</label>)}<div className="bo-actions"><button disabled={busy} onClick={() => act(() => api(`${path}/review`, {...review,approved:true}))}>Approve QA</button><button disabled={busy} onClick={() => act(() => api(`${path}/review`, {...review,approved:false}))}>Request revision</button></div><label>Revised customer copy<textarea value={revision} onChange={e => setRevision(e.target.value)} /></label><button disabled={busy || revision.trim().length < 20} onClick={() => act(() => api(`${path}/revise`, {brief:revision}))}>Save revision & regenerate staff outputs</button></section>}
            {order.status === 'ready_for_delivery' && <section className="bo-section"><h3>Deliver after final payment</h3><label>Final website URL<input type="url" value={delivery} onChange={e => setDelivery(e.target.value)} /></label><button disabled={busy || order.balance_paise > 0 || !delivery} onClick={() => act(() => api(`${path}/deliver`, {url:delivery}))}>Release delivery to customer</button></section>}
            <section className="bo-section"><h3>Costs & reconciliation</h3><label>Total recorded costs (₹)<input type="number" min="0" step="0.01" value={cost} onChange={e => setCost(e.target.value)} /></label><button disabled={busy} onClick={() => act(() => api(`${path}/cost`, {amount_paise:Math.round(Number(cost)*100)}))}>Save total costs</button><label>Provider payment ID<input value={paymentId} onChange={e => setPaymentId(e.target.value)} placeholder="pay_…" /></label><button disabled={busy || !paymentId} onClick={() => act(() => api('/api/office/payments/reconcile', {payment_id:paymentId}))}>Verify payment with provider</button></section>
            <details className="bo-section"><summary>Payment attempts & recovery</summary>{order.checkouts.map(c => <div key={c.id}><p>{c.mode} · {money(c.amount)} · {c.state} · {c.payment_id || c.provider_order}</p>{c.state === 'creating' && <><p className="bo-muted">Creation response was interrupted. Find receipt {c.id} in the Razorpay dashboard; enter its order ID to recover it. Do not create another payment request.</p><label>Provider order ID<input value={providerOrder} onChange={e => setProviderOrder(e.target.value)} placeholder="order_…" /></label><button disabled={busy || !providerOrder} onClick={() => act(() => api(`/api/office/checkouts/${c.id}/recover`, {provider_order_id:providerOrder}))}>Recover existing checkout</button></>}</div>)}</details><details className="bo-section"><summary>Order audit trail</summary>{order.audit.map((a,i) => <p key={i}><small>{new Date(a.at).toLocaleString()}</small> · {a.action}</p>)}</details>
          </>}
        </article>}
      </section>
    </>}
    {busy && <div className="bo-working" role="status">Saving and verifying…</div>}
  </main>
}
