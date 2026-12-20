import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const PRIMARY = '#142B3B';
const GREEN = '#16A37B';
const axis = { fontSize: 12, fill: '#7C898D' };

export function TrendChart({ data, dataKey = 'n', label = 'Count', color = GREEN, height = 220 }) {
  return (
    <div role="img" aria-label={`${label} over the last 30 days`} style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#E6EBEE" vertical={false} />
          <XAxis dataKey="date" tick={axis} tickFormatter={(d) => d.slice(5)} interval={4} />
          <YAxis tick={axis} allowDecimals={false} />
          <Tooltip labelFormatter={(d) => d} formatter={(v) => [v, label]} />
          <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart({ data, xKey, yKey, label, color = PRIMARY, height = 240, layout = 'horizontal' }) {
  const vertical = layout === 'vertical';
  return (
    <div role="img" aria-label={label} style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={data} layout={layout} margin={{ top: 8, right: 12, left: vertical ? 24 : -16, bottom: 0 }}>
          <CartesianGrid stroke="#E6EBEE" horizontal={!vertical} vertical={vertical} />
          {vertical ? <><XAxis type="number" tick={axis} allowDecimals={false} /><YAxis type="category" dataKey={xKey} tick={axis} width={90} /></>
            : <><XAxis dataKey={xKey} tick={axis} interval={0} angle={-40} textAnchor="end" height={70} tickMargin={6} /><YAxis tick={axis} allowDecimals={false} /></>}
          <Tooltip formatter={(v) => [v, label]} />
          <Bar dataKey={yKey} fill={color} radius={4} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
