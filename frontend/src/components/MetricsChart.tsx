import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

interface MetricsChartProps {
  data: any[]
}

export function MetricsChart({ data }: MetricsChartProps) {
  const formattedData = data.map((d) => ({
    ...d,
    time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  }))

  return (
    <div style={{ width: '100%', height: 300 }}>
      <ResponsiveContainer>
        <LineChart data={formattedData} margin={{ top: 8, right: 16, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.06)" vertical={false} />
          <XAxis
            dataKey="time"
            tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(255, 255, 255, 0.08)' }}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              background: '#161b26',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '12px',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
              fontSize: '12px',
              fontFamily: 'JetBrains Mono, monospace',
              color: '#f1f5f9',
            }}
            itemStyle={{ color: '#cbd5e1' }}
            labelStyle={{ color: '#f8fafc', fontWeight: 600, marginBottom: '4px' }}
          />
          <Legend
            wrapperStyle={{
              fontSize: '12px',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          />
          <Line
            type="monotone"
            dataKey="errorRate"
            stroke="#f26d6d"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#f26d6d', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#f26d6d', stroke: '#161b26', strokeWidth: 2 }}
            name="Error Rate %"
          />
          <Line
            type="monotone"
            dataKey="responseTime"
            stroke="#ff7a1a"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#ff7a1a', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#ff7a1a', stroke: '#161b26', strokeWidth: 2 }}
            name="Response (ms)"
          />
          <Line
            type="monotone"
            dataKey="dbLatency"
            stroke="#18d4a7"
            strokeWidth={2}
            dot={false}
            name="DB Latency (ms)"
          />
          <Line
            type="monotone"
            dataKey="cpu"
            stroke="#60a5fa"
            strokeWidth={1.5}
            strokeDasharray="4 2"
            dot={false}
            name="CPU %"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
