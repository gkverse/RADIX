import { Canvas } from '@react-three/fiber'
import { OrbitControls, Text } from '@react-three/drei'
import { useRef, useState } from 'react'

interface Service {
  name: string
  errorRate: number
  responseTime: number
}

interface ServiceTopologyProps {
  services: Service[]
}

function ServiceSphere({ service, position }: { service: Service; position: [number, number, number] }) {
  const meshRef = useRef(null)
  const [hovered, setHovered] = useState(false)

  // Color based on health
  const getColor = () => {
    if (service.errorRate > 20) return '#ef4444' // red
    if (service.errorRate > 5) return '#eab308' // yellow
    return '#22c55e' // green
  }

  // Size based on response time
  const getSize = () => {
    return Math.max(0.3, Math.min(1, service.responseTime / 500))
  }

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        scale={hovered ? 1.2 : 1}
      >
        <sphereGeometry args={[getSize(), 32, 32]} />
        <meshStandardMaterial
          color={getColor()}
          emissive={getColor()}
          emissiveIntensity={hovered ? 0.5 : 0.2}
        />
      </mesh>
      <Text
        position={[0, getSize() + 0.5, 0]}
        fontSize={0.2}
        color="white"
        anchorX="center"
        anchorY="bottom"
      >
        {service.name}
      </Text>
    </group>
  )
}

export function ServiceTopology({ services }: ServiceTopologyProps) {
  // Deterministic positioning based on service name
  const getPosition = (name: string, index: number): [number, number, number] => {
    const hash = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
    const angle = (hash % 360) * (Math.PI / 180)
    const radius = 3 + (index % 2)
    return [
      Math.cos(angle) * radius,
      Math.sin(index * 0.7) * 1.5,
      Math.sin(angle) * radius,
    ]
  }

  return (
    <Canvas camera={{ position: [0, 0, 8] }} style={{ width: '100%', height: '100%' }}>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />

      {services.map((service, index) => (
        <ServiceSphere
          key={service.name}
          service={service}
          position={getPosition(service.name, index)}
        />
      ))}

      <OrbitControls autoRotate autoRotateSpeed={0.5} />
    </Canvas>
  )
}