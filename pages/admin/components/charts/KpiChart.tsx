import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { KpiData } from '../../types';
import { colors } from '../../colorSystem';

interface KpiChartProps {
  data: any[];
  bars?: { key: string; name: string; color: string }[];
}

const KpiChart: React.FC<KpiChartProps> = ({ data, bars }) => {
  return (
    <div className=" h-75 w-full" dir="ltr"> {/* LTR for chart axis rendering */}
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={colors.chart.gridColorLight} />
          <XAxis dataKey="name" tick={{ fill: colors.chart.axisText, fontSize: 12 }} />
          <YAxis tick={{ fill: colors.chart.axisText, fontSize: 12 }} />
          <Tooltip 
            contentStyle={{ backgroundColor: colors.tooltip.backgroundColorAlt, borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)' }}
            formatter={(value: number) => [value.toLocaleString(), '']}
          />
          <Legend />
          {bars ? (
            bars.map(bar => (
               <Bar key={bar.key} dataKey={bar.key} name={bar.name} fill={bar.color} radius={[4, 4, 0, 0]} />
            ))
          ) : (
            <>
              <Bar dataKey="target" name="المستهدف" fill={colors.bars.target} radius={[4, 4, 0, 0]} />
              <Bar dataKey="achieved" name="المحقق" fill={colors.bars.green} radius={[4, 4, 0, 0]} />
            </>
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default KpiChart;