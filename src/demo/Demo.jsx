
import { useState, useRef } from 'react'
import DemoResult from './DemoResult.jsx'
import './Demo.css'

const UPLOAD_URL = `${import.meta.env.VITE_API_URL}/webhook/upload-invoice`

const STEPS = [
  { id: 'upload',   label: 'Uploading invoice...' },
  { id: 'extract',  label: 'AI reading invoice...' },
  { id: 'validate', label: 'Checking calculations...' },
  { id: 'done',     label: 'Finalizing result...' },
]

export default function Demo() {
  const [file, setFile]         = useState(null)
  const [dragging, setDragging] = useState(false)
  const [phase, setPhase]       = useState('idle')
  const [stepIdx, setStepIdx]   = useState(0)
  const [result, setResult]     = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const inputRef                = useRef()

  const onDragOver  = e => { e.preventDefault(); setDragging(true) }
  const onDragLeave = ()  => setDragging(false)

  const onDrop = e => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f?.type === 'application/pdf') setFile(f)
    else alert('Please drop a PDF file.')
  }

  const onFileChange = e => {
    const f = e.target.files[0]
    if (f) setFile(f)
  }

  const handleSubmit = async () => {
    if (!file) return

    setPhase('processing')
    setStepIdx(0)

    let idx = 0
    const timer = setInterval(() => {
      idx += 1
      if (idx < STEPS.length - 1) setStepIdx(idx)
      else clearInterval(timer)
    }, 2200)

    try {
      const form = new FormData()
      form.append('file', file, file.name)

      const res = await fetch(UPLOAD_URL, {
        method: 'POST',
        headers: { 'ngrok-skip-browser-warning': 'true' },
        body: form,
      })

      clearInterval(timer)

      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || `Server error (${res.status})`)
      }

      const data = await res.json()
      setStepIdx(STEPS.length - 1)

      setTimeout(() => {
        // ✅ FIX: handle array response from backend
        setResult(Array.isArray(data) ? data[0] : data)
        setPhase('result')
      }, 600)

    } catch (err) {
      clearInterval(timer)
      setErrorMsg(
        "Something went wrong while processing the invoice.\n\nTry again or use a different PDF."
      )
      setPhase('error')
    }
  }

  const reset = () => {
    setFile(null)
    setPhase('idle')
    setStepIdx(0)
    setResult(null)
    setErrorMsg('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const fetchSample = () => {
    setPhase('processing')
    setStepIdx(0)

    setTimeout(() => {
      setResult({
        status: "FLAG",
        flag_reason: "Total mismatch",
        invoice_number: "INV-001",
        vendor_name: "Demo Vendor",
        total_amount: 1200,
        expected_total: 1200,
        calculated_total: 1000
      })
      setPhase('result')
    }, 4000)
  }

  return (
    <div className="demo-page">

      {/* HEADER */}
      <header className="demo-header">
        <div className="demo-header__logo">
          <span className="demo-header__icon">◈</span>
          <span className="demo-header__title">Invoice Auditor</span>
        </div>
        <span className="demo-header__badge">Live Demo</span>
      </header>

      {/* IDLE */}
      {phase === 'idle' && (
        <section className="demo-upload-section">
          <p className="demo-eyebrow">Try it yourself</p>
          <h1 className="demo-hero">
            Drop your invoice.<br />We'll audit it in seconds.
          </h1>

          <p className="demo-sub">
            Powered by Gemini Vision AI + n8n. Validates line items,
            totals, tax, and signatures.
          </p>

          <div
            className={`dropzone ${dragging ? 'dropzone--over' : ''} ${file ? 'dropzone--has-file' : ''}`}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClick={() => !file && inputRef.current.click()}
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              style={{ display: 'none' }}
              onChange={onFileChange}
            />

            {!file ? (
              <>
                <div className="dropzone__icon">📄</div>
                <p className="dropzone__label">Drag & drop a PDF invoice</p>
                <p className="dropzone__hint">or click to browse</p>
              </>
            ) : (
              <>
                <div className="dropzone__icon">✅</div>
                <p className="dropzone__label dropzone__label--file">{file.name}</p>
                <p className="dropzone__hint">{(file.size / 1024).toFixed(1)} KB · PDF</p>
              </>
            )}
          </div>

          <button
            className={`btn-run ${!file ? 'btn-run--disabled' : ''}`}
            disabled={!file}
            onClick={handleSubmit}
          >
            Run Audit →
          </button>

          <button onClick={fetchSample} className="btn-run" style={{ marginTop: 10 }}>
            Try Sample Invoice
          </button>

        </section>
      )}

      {/* PROCESSING */}
      {phase === 'processing' && (
        <section className="demo-processing">
          <div className="processing-card">
            <div className="processing-spinner" />

            <p style={{ marginBottom: '10px', fontSize: '13px', color: '#6b6b65' }}>
              🤖 AI is analyzing your invoice...
            </p>

            <div className="processing-steps">
              {STEPS.map((s, i) => {
                const state = i < stepIdx ? 'done' : i === stepIdx ? 'active' : 'waiting'
                return (
                  <div key={s.id} className={`pstep pstep--${state}`}>
                    <span className="pstep__dot">
                      {state === 'done' ? '✓' : state === 'active' ? '●' : '○'}
                    </span>
                    <span className="pstep__label">{s.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* ERROR */}
      {phase === 'error' && (
        <section className="demo-error">
          <div className="error-card">
            <div className="error-card__icon">⚠</div>
            <h3>Processing failed</h3>
            <p>{errorMsg}</p>
            <button className="btn-run" onClick={reset}>
              Try again
            </button>
          </div>
        </section>
      )}

      {/* RESULT */}
      {phase === 'result' && result && (
        <DemoResult result={result} fileName={file?.name} onReset={reset} />
      )}

    </div>
  )
}
