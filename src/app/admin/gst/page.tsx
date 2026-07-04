'use client'
// src/app/admin/gst/page.tsx
import { useState } from 'react'

interface GSTLine { month: string; taxable: number; cgst: number; sgst: number; igst: number; total: number; orders: number }

const MOCK_DATA: GSTLine[] = [
  { month: 'Jan 2025', taxable: 284000, cgst: 21800, sgst: 21800, igst: 0, total: 43600, orders: 142 },
  { month: 'Feb 2025', taxable: 312000, cgst: 24200, sgst: 24200, igst: 0, total: 48400, orders: 158 },
  { month: 'Mar 2025', taxable: 398000, cgst: 30400, sgst: 30400, igst: 0, total: 60800, orders: 201 },
  { month: 'Apr 2025', taxable: 356000, cgst: 27600, sgst: 27600, igst: 0, total: 55200, orders: 179 },
  { month: 'May 2025', taxable: 421000, cgst: 32100, sgst: 32100, igst: 0, total: 64200, orders: 214 },
  { month: 'Jun 2025', taxable: 487000, cgst: 37200, sgst: 37200, igst: 0, total: 74400, orders: 248 },
]

export default function AdminGSTPage() {
  const [year, setYear] = useState('2025')
  const [quarter, setQuarter] = useState('all')
  const [exporting, setExporting] = useState(false)

  const data = MOCK_DATA
  const totals = data.reduce((acc, row) => ({
    taxable: acc.taxable + row.taxable, cgst: acc.cgst + row.cgst,
    sgst: acc.sgst + row.sgst, igst: acc.igst + row.igst,
    total: acc.total + row.total, orders: acc.orders + row.orders,
  }), { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0, orders: 0 })

  async function exportGSTR(type: 'GSTR1' | 'GSTR3B') {
    setExporting(true)
    // Build CSV
    const header = 'Month,Taxable Amount,CGST,SGST,IGST,Total GST,Orders\n'
    const rows = data.map(r => `${r.month},${r.taxable},${r.cgst},${r.sgst},${r.igst},${r.total},${r.orders}`).join('\n')
    const csv = header + rows
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `EveKart_${type}_${year}.csv`; a.click()
    URL.revokeObjectURL(url)
    setExporting(false)
  }

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 24, fontFamily: 'system-ui, sans-serif', minHeight: '100vh', color: '#1a1a1a' },
    h1: { fontSize: 22, fontWeight: 700, letterSpacing: -0.5 },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, padding: '18px 20px', marginBottom: 16 },
    metric: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, padding: '14px 18px', textAlign: 'center' },
    metricVal: { fontSize: 22, fontWeight: 700 },
    table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
    th: { padding: '10px 14px', textAlign: 'left' as const, fontWeight: 600, fontSize: 11, color: '#888', borderBottom: '1px solid #e0dfdb', background: '#f9f9f7' },
    td: { padding: '12px 14px', borderBottom: '1px solid #f0efeb' },
    tfoot: { padding: '12px 14px', fontWeight: 700, background: '#f9f9f7', borderTop: '2px solid #6C47FF', color: '#6C47FF' },
    btn: { padding: '9px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 },
  }

  const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`

  return (
    <div style={s.page}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={s.h1}>GST & Finance</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>GSTIN: {process.env.NEXT_PUBLIC_STORE_GSTIN ?? '27AAAAA0000A1Z5'}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', fontSize: 13, fontFamily: 'inherit', background: '#fff' }}
            value={year} onChange={e => setYear(e.target.value)}>
            <option value="2025">FY 2025-26</option>
            <option value="2024">FY 2024-25</option>
          </select>
          <button onClick={() => exportGSTR('GSTR1')} disabled={exporting}
            style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF' }}>
            📥 Export GSTR-1
          </button>
          <button onClick={() => exportGSTR('GSTR3B')} disabled={exporting}
            style={{ ...s.btn, background: '#00C9A718', color: '#007A65' }}>
            📥 Export GSTR-3B
          </button>
          <button style={{ ...s.btn, background: '#FFB80018', color: '#8A6A00' }}>
            📋 P&L Report
          </button>
        </div>
      </div>

      {/* Summary metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Total Taxable', val: fmt(totals.taxable), color: '#6C47FF' },
          { label: 'Total CGST', val: fmt(totals.cgst), color: '#2E86DE' },
          { label: 'Total SGST', val: fmt(totals.sgst), color: '#2E86DE' },
          { label: 'Total GST Collected', val: fmt(totals.total), color: '#FF5A4E' },
          { label: 'Total Orders', val: totals.orders.toString(), color: '#00C9A7' },
        ].map(m => (
          <div key={m.label} style={s.metric}>
            <div style={{ ...s.metricVal, color: m.color }}>{m.val}</div>
            <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>{m.label}</div>
          </div>
        ))}
      </div>

      {/* GST Rate Breakdown */}
      <div style={{ ...s.card, marginBottom: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>GST Collection by Rate</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
          {[
            { rate: '5%', amount: 28400, category: 'Food, essentials' },
            { rate: '12%', amount: 84600, category: 'Books, processed food' },
            { rate: '18%', amount: 162800, category: 'Electronics, clothing' },
            { rate: '28%', amount: 47200, category: 'Luxury goods' },
          ].map(item => (
            <div key={item.rate} style={{ background: '#f9f9f7', borderRadius: 8, padding: 14 }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#6C47FF' }}>{item.rate}</div>
              <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>{fmt(item.amount)}</div>
              <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>{item.category}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly Table */}
      <div style={s.card}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Monthly GST Summary — FY {year}-{parseInt(year)+1-2000}</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Month</th>
                <th style={s.th}>Orders</th>
                <th style={s.th}>Taxable Value</th>
                <th style={s.th}>CGST (9%)</th>
                <th style={s.th}>SGST (9%)</th>
                <th style={s.th}>IGST (18%)</th>
                <th style={s.th}>Total GST</th>
                <th style={s.th}>Invoice</th>
              </tr>
            </thead>
            <tbody>
              {data.map(row => (
                <tr key={row.month}>
                  <td style={{ ...s.td, fontWeight: 600 }}>{row.month}</td>
                  <td style={s.td}>{row.orders}</td>
                  <td style={s.td}>{fmt(row.taxable)}</td>
                  <td style={s.td}>{fmt(row.cgst)}</td>
                  <td style={s.td}>{fmt(row.sgst)}</td>
                  <td style={{ ...s.td, color: '#aaa' }}>—</td>
                  <td style={{ ...s.td, fontWeight: 700, color: '#6C47FF' }}>{fmt(row.total)}</td>
                  <td style={s.td}>
                    <button style={{ background: 'none', border: 'none', color: '#6C47FF', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit', fontWeight: 600, padding: 0 }}>
                      Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td style={s.tfoot}>Total</td>
                <td style={s.tfoot}>{totals.orders}</td>
                <td style={s.tfoot}>{fmt(totals.taxable)}</td>
                <td style={s.tfoot}>{fmt(totals.cgst)}</td>
                <td style={s.tfoot}>{fmt(totals.sgst)}</td>
                <td style={s.tfoot}>—</td>
                <td style={s.tfoot}>{fmt(totals.total)}</td>
                <td style={s.tfoot}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Razorpay Settlements */}
      <div style={s.card}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Razorpay Settlement Status</div>
        <div style={{ fontSize: 12, color: '#888', marginBottom: 14 }}>Latest 5 settlements from your Razorpay account</div>
        <div style={{ fontSize: 13, color: '#888', padding: '20px 0', textAlign: 'center' }}>
          Connect Razorpay API to auto-import settlement data.<br />
          <span style={{ color: '#6C47FF', cursor: 'pointer', fontWeight: 600 }}>Configure in Settings →</span>
        </div>
      </div>

      {/* Important Notes */}
      <div style={{ background: '#FFB80010', border: '1px solid #FFB80040', borderRadius: 10, padding: '14px 18px' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#8A6A00', marginBottom: 6 }}>📋 GST Filing Reminders</div>
        <div style={{ fontSize: 12, color: '#8A6A00', lineHeight: 2 }}>
          • GSTR-1 due: 11th of every month (for monthly filers)<br />
          • GSTR-3B due: 20th of every month<br />
          • GSTR-9 (Annual): 31st December<br />
          • Share the exported CSV with your CA for filing
        </div>
      </div>
    </div>
  )
}
