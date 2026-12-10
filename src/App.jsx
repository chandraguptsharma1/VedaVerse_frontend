import React, { lazy, Suspense, useState } from 'react'
import BusinessOffice from './components/BusinessOffice'
import { token } from './officeApi'
const World = lazy(() => import('./WorldApp'))
export default function App() {
  const [world, setWorld] = useState(false)
  if (!world || !token()) return <BusinessOffice onWorld={() => setWorld(true)} />
  return <Suspense fallback={<div className="business-office">Loading 3D office…</div>}><World /><button className="bo-world-button" onClick={() => setWorld(false)}>Orders & earning desk</button></Suspense>
}
