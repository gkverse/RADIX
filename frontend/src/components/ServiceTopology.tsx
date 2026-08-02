import { Canvas } from '@react-three/fiber'
import { OrbitControls, Text } from '@react-three/drei'
import { useNavigate } from 'react-router-dom'
import { useRef } from 'react'
import * as THREE from 'three'

interface ServiceData {
  name: string
  errorRate: number
  responseTime: number
  cpu: number
}

function getPosition(name: string, index: number): [number, number, number] {
  const hash = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const angle = (hash % 360) * (Math.PI / 180)
  const radius = 2.5 + (index % 2) * 1.2
  return [
    Math.cos(angle) * radius,
    Math.sin(index * 0.9) * 1.2,
    Math.sin(angle) * radius,
  ]
}

function ServiceSphere({ service, position }: { service: ServiceData; position: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const navigate = useNavigate()

  const color = service.errorRate > 20
    ? '#ef4444'
    : service.errorRate > 5
    ? '#eab308'
    : '#22c55e'

  const size = Math.max(0.25, Math.min(0.8, service.responseTime / 500))

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={() => navigate(`/incidents?service=${service.name}`)}
        onPointerOver={() => { if (meshRef.current) meshRef.current.scale.setScalar(1.15) }}
        onPointerOut={() => { if (meshRef.current) meshRef.current.scale.setScalar(1) }}
      >
        <sphereGeometry args={[size, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.35}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
      {/* Glow ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[size + 0.05, size + 0.12, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.15} side={THREE.DoubleSide} />
      </mesh>
      <Text
        position={[0, size + 0.35, 0]}
        fontSize={0.18}
        color="#a89888"
        anchorX="center"
        anchorY="bottom"
        font="/fonts/Inter-Regular.woff"
      >
        {service.name}
      </Text>
    </group>
  )
}

function ConnectionLines({ services }: { services: ServiceData[] }) {
  const positions = services.map((s, i) => getPosition(s.name, i))

  return (
    <>
      {positions.map((pos, i) => {
        if (i === 0) return null
        const prevPos = positions[i - 1]
        const points = [
          new THREE.Vector3(...prevPos),
          new THREE.Vector3(...pos),
        ]
        const geometry = new THREE.BufferGeometry().setFromPoints(points)
        return (
          <line key={i} geometry={geometry}>
            <lineBasicMaterial color="#e8651a" transparent opacity={0.12} />
          </line>
        )
      })}
    </>
  )
}

interface ServiceTopologyProps {
  services: ServiceData[]
}

export function ServiceTopology({ services }: ServiceTopologyProps) {
  return (
    <Canvas
      camera={{ position: [0, 1.5, 7], fov: 50 }}
      style={{ width: '100%', height: '100%', background: '#0c0806' }}
    >
      {/* Lighting — warm tones */}
      <ambientLight intensity={0.4} color="#ffdbb5" />
      <pointLight position={[8, 8, 8]} intensity={0.8} color="#e8651a" />
      <pointLight position={[-5, -3, 5]} intensity={0.3} color="#fdba74" />

      {/* Controls */}
      <OrbitControls
        autoRotate
        autoRotateSpeed={0.4}
        enablePan={false}
        minDistance={4}
        maxDistance={12}
      />

      {/* Services */}
      {services.map((svc, i) => (
        <ServiceSphere
          key={svc.name}
          service={svc}
          position={getPosition(svc.name, i)}
        />
      ))}

      {/* Connection lines */}
      <ConnectionLines services={services} />

      {/* Floor grid */}
      <gridHelper args={[20, 40, '#1a110c', '#1a110c']} position={[0, -2, 0]} />
    </Canvas>
  )
}