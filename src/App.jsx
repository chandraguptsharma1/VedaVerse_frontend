import React, { useEffect } from 'react'
import { useOfficeStore } from './store/useOfficeStore'
import OfficeScene from './components/OfficeScene'
import HudOverlay from './components/HudOverlay'
import LandscapePrompt from './components/LandscapePrompt'

export default function App() {
  const fetchInitialState = useOfficeStore((s) => s.fetchInitialState)
  const connectWebSocket = useOfficeStore((s) => s.connectWebSocket)

  useEffect(() => {
    fetchInitialState()
    connectWebSocket()
  }, [fetchInitialState, connectWebSocket])

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#090d16]">
      <OfficeScene />
      <HudOverlay />
      <LandscapePrompt />
    </main>
  )
}
