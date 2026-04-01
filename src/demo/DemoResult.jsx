import { useState } from 'react'
import PayModal from '../components/PayModal.jsx'
import './Demo.css'

const OVERRIDE_URL = `${import.meta.env.VITE_API_URL}/webhook/override-handler-demo`

export default function DemoResult({ result, fileName, onReset }) {
  const r = Array.isArray(result) ? result[0] : result

  // Support both PascalCase (n8n output) and snake_case (fallback)
  const vendor        = r.Vendor         || r.vendor_name    || '—'
  const invoiceNum    = r.Invoice_Number  || r.invoice_number || null
  const invoiceDate   = r.Invoice_Date    || r.invoice_date   || ''
  const totalAmount   = r.Total_Amount    || r.total_amount   || 0
  const sigPresent    = r.Signature_Present ?? r.signature_present
  const expectedTotal = r.expected_total
  const warningReason = r.Warning_Reason  || r.warning_reason || ''
  const taxAmount     = r.tax_amount      || 0
  const shipping      = r.shipping        || 0
  const subtotal      = r.subtotal        || null
  const discount      = r.discount        || null
  const items         = r.items           || []

  const [status, setStatus]         = useState(r.Status || r.status)
  const [flagReason, setFlagReason] = useState(r.Flag_Reason || r.flag_reason)
  const [payInvoice, setPayInvoice] = useState(null)
  const [toast, setToast]           = useState(null)

  const showToast = (msg, type = 'info') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2500)
  }

  const handleOverride = async () => {
    showToast('Overriding...', 'info')
    try {
      await fetch(OVERRIDE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({ invoice_number: invoiceNum }),
      })
    } catch (_) { /* fire-and-forget */ }
    setStatus('PASS')
    setFlagReason('Manual Override')
    showToast('Invoice overridden to PASS!', 'success')
  }

  const invoiceForPay = {
    Vendor: vendor,
    Invoice_Number: invoiceNum,
    Invoice_Date: invoiceDate,
    Total_Amount: totalAmount,
    Status: status,
  }

  return (
    <section className="demo-result">
      {toast && <div className={`toast toast--${toast.type}`}>{toast.msg}</div>}

      {payInvoice && (
        <PayModal
          invoice={payInvoice}
          upiId=""
          onClose={() => setPayInvoice(null)}
          onPaid={() => {
            setPayInvoice(null)
            showToast('Payment initiated!', 'success')
          }}
        />
      )}

      {/* topbar */}
      <div className="result-topbar">
        <div className="result-topbar__left">
          <span className="result-topbar__file">📄 {fileName}</span>
          <span className={`badge badge--${status === 'PASS' ? 'pass' : status === 'FLAG' ? 'flag' : 'dup'}`}>
            {status}
          </span>
        </div>
        <div className="result-topbar__actions">
          {status === 'FLAG' && (
            <button className="btn btn--override" onClick={handleOverride}>Override → PASS</button>
          )}
          {status === 'PASS' && (
            <button className="btn btn--pay" onClick={() => setPayInvoice(invoiceForPay)}>
              Pay ₹{parseFloat(totalAmount || 0).toLocaleString()}
            </button>
          )}
          <button className="btn btn--ghost" onClick={onReset}>← New invoice</button>
        </div>
      </div>

      {/* status banners */}
      {status === 'FLAG' && (
        <div className="result-flag-banner">
          <span>🚩</span>
          <span>{flagReason || 'Invoice flagged'}</span>
        </div>
      )}
      {status === 'PASS' && (
        <div className="result-pass-banner">
          <span>✓</span>
          <span>All validation checks passed</span>
        </div>
      )}
      {warningReason && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '8px 16px', borderRadius: 'var(--radius-md)',
          fontSize: 13, marginBottom: 16,
          background: 'var(--amber-bg)', border: '0.5px solid var(--amber-mid)',
          color: 'var(--amber)'
        }}>
          <span>⚠</span>
          <span>{warningReason}</span>
        </div>
      )}

      {/* metric cards */}
      <div className="metrics">
        <div className="metric">
          <div className="metric__label">Vendor</div>
          <div className="metric__value metric__value--md">{vendor}</div>
          <div className="metric__sub">{invoiceDate || 'No date'}</div>
        </div>
        <div className="metric">
          <div className="metric__label">Invoice #</div>
          <div className="metric__value metric__value--md metric__value--mono">
            {invoiceNum || '—'}
          </div>
          <div className="metric__sub">Invoice number</div>
        </div>
        <div className={`metric ${status === 'PASS' ? 'metric--green' : 'metric--red'}`}>
          <div className="metric__label">Invoice total</div>
          <div className="metric__value">
            {totalAmount != null
              ? `₹${parseFloat(totalAmount).toLocaleString('en-IN')}`
              : '—'}
          </div>
          <div className="metric__sub">
            Expected: {expectedTotal != null
              ? `₹${parseFloat(expectedTotal).toFixed(2)}`
              : '—'}
          </div>
        </div>
        <div className={`metric ${status === 'PASS' ? 'metric--green' : 'metric--red'}`}>
          <div className="metric__label">Audit result</div>
          <div className="metric__value">{status}</div>
          <div className="metric__sub">
            {sigPresent === true
              ? 'Signature ✓'
              : sigPresent === false
              ? 'No signature'
              : '—'}
          </div>
        </div>
      </div>

      {/* financial breakdown + line items */}
      <div className="result-grid">

        {/* breakdown */}
        <div className="result-card">
          <div className="result-card__title">Financial breakdown</div>
          <div className="breakdown-rows">
            {[
              { label: 'Subtotal', val: subtotal,  neg: false },
              { label: 'Tax',      val: taxAmount, neg: false },
              { label: 'Shipping', val: shipping,  neg: false },
              { label: 'Discount', val: discount,  neg: true  },
            ].filter(row => row.val != null && parseFloat(row.val) !== 0).map(row => (
              <div className="breakdown-row" key={row.label}>
                <span className="breakdown-row__label">{row.label}</span>
                <span className={`breakdown-row__val ${row.neg ? 'breakdown-row__val--neg' : ''}`}>
                  {row.neg ? '−' : '+'}₹{parseFloat(row.val).toFixed(2)}
                </span>
              </div>
            ))}
            <div className="breakdown-row breakdown-row--total">
              <span className="breakdown-row__label">Total</span>
              <span className="breakdown-row__val">
                ₹{parseFloat(totalAmount || 0).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* line items */}
        {items.length > 0 && (
          <div className="result-card">
            <div className="result-card__title">Line items ({items.length})</div>
            <div className="table-wrap">
              <table className="inv-table">
                <thead>
                  <tr>
                    <th style={{ width: 'auto' }}>Item</th>
                    <th style={{ width: 50 }}>Qty</th>
                    <th style={{ width: 90 }}>Rate</th>
                    <th style={{ width: 100 }}>Total</th>
                    <th style={{ width: 50 }}>✓</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => {
                    const qty       = parseFloat(item.quantity ?? 1)
                    const rate      = parseFloat(item.rate || 0)
                    const lineTotal = parseFloat(item.line_total || 0)
                    const expected  = qty * rate
                    const hasData   = item.rate != null && item.line_total != null
                    const ok        = !hasData || Math.abs(expected - lineTotal) <= 0.5
                    return (
                      <tr key={i}>
                        <td className="td--vendor" title={item.item_name}>{item.item_name || '—'}</td>
                        <td className="td--mono">{item.quantity ?? '—'}</td>
                        <td className="td--mono">{item.rate != null ? `₹${rate.toFixed(2)}` : '—'}</td>
                        <td className="td--mono">{item.line_total != null ? `₹${lineTotal.toFixed(2)}` : '—'}</td>
                        <td>
                          {hasData
                            ? <span className={`badge ${ok ? 'badge--pass' : 'badge--flag'}`}>{ok ? '✓' : '✗'}</span>
                            : <span style={{ color: 'var(--text-3)', fontSize: 11 }}>—</span>
                          }
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* raw JSON */}
      <details className="result-raw">
        <summary className="result-raw__toggle">View extracted JSON</summary>
        <pre className="result-raw__pre">{JSON.stringify(r, null, 2)}</pre>
      </details>
    </section>
  )
}