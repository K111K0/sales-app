import React from 'react';

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: string;
    color?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon, trend, color = "text-strong" }) => {
    return (
        <div className="card-glass p-6 rounded-2xl flex flex-col justify-between h-32 relative overflow-hidden group">
            <div className="flex justify-between items-start z-10">
                <div>
                    <p className="text-gray-400 text-sm font-medium uppercase tracking-wider">{title}</p>
                    <h3 className={`text-3xl font-bold mt-2 ${color}`}>{value}</h3>
                </div>
                <div className="p-3 bg-white/5 rounded-full backdrop-blur-sm group-hover:scale-110 transition-transform">
                    {icon}
                </div>
            </div>
            {trend && (
                <div className="text-xs text-gray-400 mt-2 flex items-center gap-1 z-10">
                    <span className="text-emerald-400">{trend}</span> vs last period
                </div>
            )}
            <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-white/5 to-transparent rounded-full blur-2xl group-hover:bg-white/10 transition-all" />
        </div>
    );
};
