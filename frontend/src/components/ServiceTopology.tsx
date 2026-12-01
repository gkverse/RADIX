import { Canvas } from '@react-three/fiber'
import { OrbitControls, Text, Line } from '@react-three/drei'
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
  const radius = 2.4 + (index % 2) * 1.15
  return [
    Math.cos(angle) * radius,
    Math.sin(index * 0.9) * 1.1,
    Math.sin(angle) * radius,
  ]
}

function ServiceSphere({ service, position }: { service: ServiceData; position: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const navigate = useNavigate()

  const color =
    service.errorRate > 20
      ? '#f26d6d'
      : service.errorRate > 5
      ? '#eab308'
      : '#22c55e'

  const size = Math.max(0.28, Math.min(0.75, service.responseTime / 500))

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={() => navigate(`/incidents?q=${encodeURIComponent(service.name)}`)}
        onPointerOver={() => {
          if (meshRef.current) meshRef.current.scale.setScalar(1.15)
        }}
        onPointerOut={() => {
          if (meshRef.current) meshRef.current.scale.setScalar(1)
        }}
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
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[size + 0.05, size + 0.12, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>
      <Text
        position={[0, size + 0.35, 0]}
        fontSize={0.18}
        color="#cbd5e1"
        anchorX="center"
        anchorY="bottom"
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
        return (
          <Line
            key={i}
            points={[prevPos, pos]}
            color="#ff7a1a"
            transparent
            opacity={0.22}
            lineWidth={1}
          />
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
      style={{ width: '100%', height: '100%', background: '#0e131c' }}
    >
      <ambientLight intensity={0.45} color="#e2e8f0" />
      <pointLight position={[8, 8, 8]} intensity={0.85} color="#ff7a1a" />
      <pointLight position={[-5, -3, 5]} intensity={0.35} color="#38bdf8" />

      <OrbitControls
        autoRotate
        autoRotateSpeed={0.4}
        enablePan={false}
        minDistance={4}
        maxDistance={12}
      />

      {services.map((svc, i) => (
        <ServiceSphere
          key={svc.name}
          service={svc}
          position={getPosition(svc.name, i)}
        />
      ))}

      <ConnectionLines services={services} />

      <gridHelper args={[20, 40, '#1e293b', '#171f2e']} position={[0, -2, 0]} />
    </Canvas>
  )
}
