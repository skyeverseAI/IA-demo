
import './InvoiceTable.css'

const Badge = ({ status }) => {
  const map = {
    PASS: 'badge--pass',
    FLAG: 'badge--flag',
    DUPLICATE: 'badge--dup'
  }
  return <span className={`badge ${map[status] || ''}`}>{status}</span>
}

export default function InvoiceTable({ invoices, onPay, onOverride, showToast }) {
  if (!invoices || invoices.length === 0) {
    return <div className="table-empty">No invoices found</div>
  }

  return (
    <div className="table-wrap">
      <table className="inv-table">
        <thead>
          <tr>
            <th>Vendor</th>
            <th>Invoice #</th>
            <th>Date</th>
            <th>Amount</th>
            <th>Status</th>
            <th className="col-reason">Flag reason</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {invoices.map((inv, i) => (
            <tr key={inv.invoice_number || i}>
              
              {/* Vendor */}
              <td className="td--vendor" title={inv.vendor_name}>
                {inv.vendor_name || '—'}
              </td>

              {/* Invoice Number */}
              <td className="td--mono">
                {inv.invoice_number || 'N/A'}
              </td>

              {/* Date */}
              <td className="td--muted td--date">
                {inv.invoice_date || '—'}
              </td>

              {/* Amount */}
              <td className="td--mono">
                {inv.total_amount
                  ? `$${parseFloat(inv.total_amount).toFixed(2)}`
                  : '—'}
              </td>

              {/* Status */}
              <td>
                <Badge status={inv.status} />
              </td>

              {/* Flag Reason */}
              <td className="td--reason col-reason" title={inv.flag_reason}>
                {inv.flag_reason || inv.warning_reason || '—'}
              </td>

              {/* Actions */}
              <td className="td--actions">
                
                {inv.status === 'PASS' && (
                  <button
                    className="btn btn--pay"
                    onClick={() => onPay(inv)}
                  >
                    Pay
                  </button>
                )}

                {inv.status === 'FLAG' && (
                  <button
                    className="btn btn--override"
                    onClick={() => onOverride(inv)}
                  >
                    Override
                  </button>
                )}

                {inv.status === 'DUPLICATE' && (
                  <span className="td--muted" style={{ fontSize: '11px' }}>
                    Blocked
                  </span>
                )}

              </td>

            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
