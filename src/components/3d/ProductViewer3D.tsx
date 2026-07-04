'use client'
// src/components/3d/ProductViewer3D.tsx
// Renders a .glb 3D model with orbit controls for product detail pages.
// Falls back gracefully if no model is provided.
import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Stage, useGLTF, Html } from '@react-three/drei'

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  return <primitive object={scene as any} />
}

function Loader() {
  return (
    <Html center>
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
        fontFamily: 'system-ui, sans-serif',
      }}>
        <div style={{
          width: 28, height: 28, border: '3px solid #e0dfdb', borderTopColor: '#6C47FF',
          borderRadius: '50%', animation: 'spin 1s linear infinite',
        }} />
        <span style={{ fontSize: 12, color: '#888' }}>Loading 3D model...</span>
      </div>
    </Html>
  )
}

interface ProductViewer3DProps {
  modelUrl: string
  height?: number | string
}

export default function ProductViewer3D({ modelUrl, height = 420 }: ProductViewer3DProps) {
  const [hasError, setHasError] = useState(false)

  if (hasError) {
    return (
      <div style={{
        height, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#f7f7f5', borderRadius: 16, color: '#aaa', fontSize: 13,
        fontFamily: 'system-ui, sans-serif', flexDirection: 'column', gap: 8,
      }}>
        <div style={{ fontSize: 32 }}>📦</div>
        3D preview unavailable
      </div>
    )
  }

  return (
    <div style={{ height, borderRadius: 16, overflow: 'hidden', background: '#f7f7f5', position: 'relative' }}>
      <div style={{
        position: 'absolute', top: 12, right: 12, zIndex: 10,
        background: 'rgba(255,255,255,.9)', borderRadius: 20, padding: '4px 12px',
        fontSize: 11, fontWeight: 600, color: '#6C47FF', fontFamily: 'system-ui, sans-serif',
        display: 'flex', alignItems: 'center', gap: 4,
      }}>
        🔄 Drag to rotate
      </div>
      <Canvas
        camera={{ position: [0, 0, 4], fov: 45 }}
        onError={() => setHasError(true)}
        dpr={[1, 2]}
      >
        <Suspense fallback={<Loader />}>
          <Stage environment="city" intensity={0.5} shadows={{ type: 'contact', opacity: 0.4 }}>
            <Model url={modelUrl} />
          </Stage>
          <OrbitControls
            enableZoom={true}
            enablePan={false}
            autoRotate
            autoRotateSpeed={2}
            minDistance={2}
            maxDistance={8}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
