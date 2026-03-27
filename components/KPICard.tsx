import React from 'react';

interface KPICardProps {
  title: string;
  value: string;
  valueColor?: string;
  subText?: string;
  borderTopColor?: string;
}

export const KPICard: React.FC<KPICardProps> = ({ 
  title, 
  value, 
  valueColor = "text-gray-900", 
  subText,
  borderTopColor = "border-gray-100" // Default if not provided
}) => {
  // If a specific border color class is passed (e.g., "border-blue-500"), we use border-t-4
  const borderClass = borderTopColor !== "border-gray-100" ? `border-t-4 ${borderTopColor}` : "border border-gray-100";

  return (
    <div className={`bg-white rounded-xl shadow-sm p-6 text-center flex flex-col items-center justify-center h-32 ${borderClass}`}>
      <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{title}</h3>
      <p className={`text-4xl font-bold ${valueColor}`}>{value}</p>
      {subText && <p className="text-sm text-gray-500 mt-1 italic">{subText}</p>}
    </div>
  );
};