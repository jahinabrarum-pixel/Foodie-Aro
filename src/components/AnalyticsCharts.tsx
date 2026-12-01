import React, { useMemo, useState } from 'react';
import type { Order } from '../types';
import { formatBDT } from '../utils/commerce';

export const RevenueAndStatusCharts: React.FC<{ orders: Order[] }> = ({ orders }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const revenueByRestaurant = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'Cancelled') continue;
      map.set(o.restaurantName, (map.get(o.restaurantName) || 0) + o.total);
    }
    const entries = Array.from(map.entries())
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
    if (entries.length === 0) {
      return [
        { name: "Sultan's Kacchi", revenue: 0 },
        { name: 'Dhakaiya Heritage', revenue: 0 },
        { name: 'Smash & Brioche', revenue: 0 },
      ];
    }
    return entries;
  }, [orders]);

  const maxRev = Math.max(100, ...revenueByRestaurant.map((r) => r.revenue));

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      'Order Placed': 0,
      'Order Confirmed': 0,
      Preparing: 0,
      'Ready for Pickup': 0,
      'Out for Delivery': 0,
      Delivered: 0,
      Cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return Object.entries(counts);
  }, [orders]);

  const totalOrders = Math.max(1, orders.length);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Interactive SVG Revenue Bar Chart */}
      <div className="lg:col-span-7 bg-white border border-[#EFE6DA] rounded-3xl p-5 shadow-foodi-card space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#1E1B18] font-display">Revenue by Kitchen</h3>
            <p className="text-xs text-[#6B6259]">Live BDT revenue from active & completed orders</p>
          </div>
          {hoveredIdx !== null && revenueByRestaurant[hoveredIdx] && (
            <span className="text-xs font-mono-num font-bold text-[#FF6B1A]">
              {revenueByRestaurant[hoveredIdx].name}: {formatBDT(revenueByRestaurant[hoveredIdx].revenue)}
            </span>
          )}
        </div>

        <svg viewBox="0 0 560 220" className="w-full h-52" role="img" aria-label="Revenue by kitchen bar chart">
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
            const y = 180 - tick * 150;
            return (
              <g key={tick}>
                <line x1="56" y1={y} x2="545" y2={y} stroke="#EFE6DA" strokeWidth="1" />
                <text x="48" y={y + 4} textAnchor="end" fontSize="10" fill="#6B6259" fontFamily="JetBrains Mono, monospace">
                  {Math.round(maxRev * tick)}
                </text>
              </g>
            );
          })}

          {revenueByRestaurant.map((row, idx) => {
            const barWidth = 52;
            const gap = (480 - revenueByRestaurant.length * barWidth) / Math.max(1, revenueByRestaurant.length + 1);
            const x = 60 + gap * (idx + 1) + barWidth * idx;
            const barHeight = Math.max(4, (row.revenue / maxRev) * 150);
            const y = 180 - barHeight;
            const active = hoveredIdx === idx;
            return (
              <g
                key={row.name}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx="8"
                  fill={active ? '#EA580C' : '#FF6B1A'}
                />
                <text
                  x={x + barWidth / 2}
                  y="200"
                  textAnchor="middle"
                  fontSize="10"
                  fill="#6B6259"
                >
                  {row.name.slice(0, 11)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Order Pipeline Breakdown */}
      <div className="lg:col-span-5 bg-white border border-[#EFE6DA] rounded-3xl p-5 shadow-foodi-card space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[#1E1B18] font-display">Order Status Distribution</h3>
          <p className="text-xs text-[#6B6259]">Across {orders.length} recorded orders</p>
        </div>
        <div className="space-y-3">
          {statusCounts.map(([status, count]) => {
            const pct = Math.round((count / totalOrders) * 100);
            return (
              <div key={status} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#1E1B18]">{status}</span>
                  <span className="font-mono-num text-[#6B6259]">
                    {count} ({orders.length ? pct : 0}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F6EDE2] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      status === 'Delivered'
                        ? 'bg-[#16A34A]'
                        : status === 'Cancelled'
                          ? 'bg-red-500'
                          : 'bg-[#FF6B1A]'
                    }`}
                    style={{ width: `${orders.length ? pct : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
