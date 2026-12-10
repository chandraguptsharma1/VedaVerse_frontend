import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { audioManager } from '../../audio/AudioManager'
import { useStudioStore, studioScreenState } from '../../store/useStudioStore'
import { DOOR_CX, HZ, STUDIO_AGENTS, lwv } from '../../scene/rellybee/layout'

/*
 * RellyBee positional audio, layered on the shared AudioManager (so master volume, mute and ambience settings apply):
 *   projector hum   – at the ceiling projector, only while a REAL (non-demo) review screening is active
 *   render chime    – at the editing desk, only when a person moves a REAL project out of "Rendering"
 *   door            – the studio door when a visitor goes in or out
 * Typing, mouse and footsteps come from each employee (StudioAgents). Demo data never makes task sounds.
 */
export default function StudioAudio() {
  const scene = useThree((s) => s.scene)
  const projector = useRef(null)
  const pos = useMemo(
    () => ({
      projector: lwv(1.16, 0.45, 2.65),
      kai: lwv(STUDIO_AGENTS.rb_kai.desk[0] + 0.3, 0.3, 1.0),
      door: lwv(DOOR_CX, HZ, 1.0),
    }),
    [],
  )

  useEffect(() => {
    const loop = audioManager.createLoop('rbProjector', { parent: scene, position: pos.projector, tau: 0.6 })
    projector.current = loop
    audioManager.preload(['rbProjector', 'rbRenderDone', 'doorCreak'])
    return () => loop.dispose()
  }, [scene, pos])

  // render-completion notification: a real project leaving the rendering stage
  useEffect(() => {
    return useStudioStore.subscribe((s, prev) => {
      if (s.projects === prev.projects) return
      for (const p of s.projects) {
        const before = prev.projects.find((q) => q.id === p.id)
        if (before && before.stageId === 'rendering' && p.stageId !== 'rendering') {
          audioManager.play('rbRenderDone', { position: pos.kai, cooldown: 2, waitLoad: true })
        }
      }
    })
  }, [pos])

  // door when entering / leaving
  const prev = useRef(useStudioStore.getState().studioView)
  useEffect(
    () =>
      useStudioStore.subscribe((s) => {
        if (!!s.studioView !== !!prev.current) {
          audioManager.play('doorCreak', { position: pos.door, volume: 1.2, cooldown: 1 })
        }
        prev.current = s.studioView
      }),
    [pos],
  )

  useFrame(() => {
    const l = projector.current
    if (!l) return
    const st = studioScreenState()
    const real = st.screening && useStudioStore.getState().projects.some((p) => p.status === 'active' && p.stageId === 'review')
    l.setLevel(real ? 0.8 : 0)
  })
  return null
}
