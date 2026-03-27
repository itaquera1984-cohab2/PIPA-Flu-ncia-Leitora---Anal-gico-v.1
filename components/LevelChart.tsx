import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Student, ChartData } from '../types';
import { getClass } from '../utils';

interface LevelChartProps {
  students: Student[];
  ifl: string;
}

export const LevelChart: React.FC<LevelChartProps> = ({ students, ifl }) => {
  
  const processData = (): ChartData[] => {
    const counts: Record<string, { count: number; color: string }> = {
      "Nível 1": { count: 0, color: '#ef4444' },
      "Nível 2": { count: 0, color: '#f97316' },
      "Nível 3": { count: 0, color: '#f59e0b' },
      "Nível 4": { count: 0, color: '#eab308' },
      "Leitor Iniciante": { count: 0, color: '#84cc16' },
      "Leitor Fluente": { count: 0, color: '#10b981' },
    };

    students.forEach(s => {
      const info = getClass(s);
      if (counts[info.label]) {
        counts[info.label].count++;
      }
    });

    return Object.keys(counts).map(key => ({
      name: key,
      value: counts[key].count,
      color: counts[key].color
    })).filter(item => item.value > 0);
  };

  const data = processData();
  const chartData = data.length > 0 ? data : [{ name: 'Sem dados', value: 1, color: '#e5e7eb' }];

  return (
    <div className="h-64 w-full relative">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={2}
            dataKey="value"
            stroke="none"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          
          {/* Center Text for IFL */}
          <text x="50%" y="50%" dy={-5} textAnchor="middle" className="text-5xl font-extrabold fill-blue-900">
            {ifl}
          </text>
          <text x="50%" y="50%" dy={20} textAnchor="middle" className="text-xs font-bold uppercase fill-gray-400">
            IFL
          </text>

          <Tooltip 
             contentStyle={{ backgroundColor: 'white', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
             formatter={(value: number) => [value, 'Alunos']}
          />
          <Legend 
            verticalAlign="bottom" 
            height={36}
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '10px', fontWeight: 600, paddingTop: '10px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};