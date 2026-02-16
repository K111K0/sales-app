import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendData } from '../../types';
import { colors } from '../../colorSystem';

interface TrendChartProps {
  data: TrendData[];
  type: 'daily' | 'weekly' | 'monthly';
}

const TrendChart: React.FC<TrendChartProps> = ({ data, type }) => {
  return (
    <div className="h-87.5 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{
            top: 10,
            right: 30,
            left: 0,
            bottom: 0,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={colors.chart.gridColor} />
          <XAxis 
            dataKey="period" 
            tick={{ fill: colors.chart.textColor, fontSize: 12 }} 
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => {
              // Simple formatting for readability
              if (type === 'monthly') {
                const parts = value.split('-');
                if (parts.length > 1) return `${parts[1]}/${parts[0]}`;
              }
              return value;
            }}
          />
          <YAxis 
            tick={{ fill: colors.chart.textColor, fontSize: 12 }} 
            axisLine={false}
            tickLine={false}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: colors.tooltip.backgroundColor, borderRadius: '12px', border: `1px solid ${colors.tooltip.borderColor}`, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
            formatter={(value: number) => [value.toLocaleString(), '']}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} />
          <Area type="monotone" dataKey="calls" name="مكالمات" stackId="1" stroke={colors.bars.blue} fill={colors.bars.blue} fillOpacity={0.6} />
          <Area type="monotone" dataKey="visits" name="زيارات" stackId="1" stroke={colors.bars.green} fill={colors.bars.green} fillOpacity={0.6} />
          <Area type="monotone" dataKey="orders" name="طلبات" stackId="1" stroke={colors.bars.orange} fill={colors.bars.orange} fillOpacity={0.6} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TrendChart;