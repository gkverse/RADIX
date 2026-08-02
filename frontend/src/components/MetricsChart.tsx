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
    <div style={{ width: '100%', height: 280 }}>
      <ResponsiveContainer>
        <LineChart data={formattedData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(232, 101, 26, 0.08)"
            vertical={false}
          />
          <XAxis
            dataKey="time"
            tick={{ fill: '#6b5c50', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(232, 101, 26, 0.1)' }}
          />
          <YAxis
            tick={{ fill: '#6b5c50', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              background: '#1e1410',
              border: '1px solid rgba(232, 101, 26, 0.2)',
              borderRadius: '8px',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
              fontSize: '12px',
              fontFamily: 'JetBrains Mono, monospace',
              color: '#f5f0eb',
            }}
            itemStyle={{ color: '#a89888' }}
            labelStyle={{ color: '#f5f0eb', fontWeight: 600, marginBottom: '4px' }}
          />
          <Legend
            wrapperStyle={{
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace',
            }}
          />
          <Line
            type="monotone"
            dataKey="errorRate"
            stroke="#e8651a"
            strokeWidth={2}
            dot={{ r: 3, fill: '#e8651a', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#e8651a', stroke: '#1e1410', strokeWidth: 2 }}
            name="Error Rate %"
          />
          <Line
            type="monotone"
            dataKey="responseTime"
            stroke="#fb923c"
            strokeWidth={2}
            dot={{ r: 3, fill: '#fb923c', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#fb923c', stroke: '#1e1410', strokeWidth: 2 }}
            name="Response (ms)"
          />
          <Line
            type="monotone"
            dataKey="cpu"
            stroke="#fdba74"
            strokeWidth={1.5}
            strokeDasharray="4 2"
            dot={false}
            name="CPU %"
          />
          <Line
            type="monotone"
            dataKey="dbLatency"
            stroke="#7c2d12"
            strokeWidth={1.5}
            strokeDasharray="4 2"
            dot={false}
            name="DB Latency (ms)"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}