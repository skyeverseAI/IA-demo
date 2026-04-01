import { Routes, Route, Navigate } from 'react-router-dom'
import Demo from './demo/Demo.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/"     element={<Demo />} />
      <Route path="/demo" element={<Demo />} />
      <Route path="*"     element={<Navigate to="/" replace />} />
    </Routes>
  )
}
