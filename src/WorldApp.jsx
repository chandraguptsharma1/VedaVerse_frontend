import React, { useEffect } from 'react'
import { useOfficeStore } from './store/useOfficeStore'
import OfficeScene from './components/OfficeScene'
import HudOverlay from './components/HudOverlay'
import LandscapePrompt from './components/LandscapePrompt'
import IslandLanding from './components/IslandLanding'
import StudioHud, { LocationNav } from './components/rellybee/StudioHud'
import { useStudioStore } from './store/useStudioStore'

export default function WorldApp() {
  const fetchInitialState = useOfficeStore((s) => s.fetchInitialState)
  const connectWebSocket = useOfficeStore((s) => s.connectWebSocket)

  useEffect(() => {
    fetchInitialState()
    connectWebSocket()
  }, [fetchInitialState, connectWebSocket])

  const view = useOfficeStore((s) => s.view)
  const inOffice = view === 'office'
  const place = useStudioStore((s) => s.place)
  const inStudio = !inOffice && place === 'studio'

  return (
    <main
      className={`relative w-screen h-[100dvh] overflow-hidden bg-[#a9deed]`}
    >
      {/* One continuous world: the island landing and the office are the same building. */}
      <OfficeScene />
      {inOffice ? <HudOverlay /> : inStudio ? <StudioHud /> : <IslandLanding />}
      <LocationNav />
      <LandscapePrompt />
    </main>
  )
}
