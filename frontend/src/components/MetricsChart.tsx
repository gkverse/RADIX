import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface MetricData {
  timestamp: string
  errorRate: number
  responseTime: number
  cpu: number
  dbLatency: number
}

interface MetricsChartProps {
  data: MetricData[]
}

export function MetricsChart({ data }: MetricsChartProps) {
  // Format data for Recharts
  const chartData = data.map((d) => ({
    time: new Date(d.timestamp).toLocaleTimeString(),
    errorRate: d.errorRate,
    responseTime: d.responseTime,
    cpu: d.cpu,
    dbLatency: d.dbLatency,
  }))

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis dataKey="time" stroke="#9ca3af" style={{ fontSize: '12px' }} />
        <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#111827',
            border: '1px solid #1f2937',
            borderRadius: '4px',
            color: '#fff',
          }}
        />
        <Legend wrapperStyle={{ color: '#9ca3af' }} />
        <Line
          type="monotone"
          dataKey="errorRate"
          stroke="#ef4444"
          dot={false}
          name="Error Rate (%)"
        />
        <Line
          type="monotone"
          dataKey="responseTime"
          stroke="#3b82f6"
          dot={false}
          name="Response Time (ms)"
        />
        <Line
          type="monotone"
          dataKey="cpu"
          stroke="#f59e0b"
          dot={false}
          name="CPU (%)"
        />
        <Line
          type="monotone"
          dataKey="dbLatency"
          stroke="#8b5cf6"
          dot={false}
          name="DB Latency (ms)"
        />
      </LineChart>
    </ResponsiveContainer>
  )
}