import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  TooltipProps,
} from "recharts";
import {
  NameType,
  ValueType,
} from "recharts/types/component/DefaultTooltipContent";

type ChartData = {
  name: string;
  Users: number;
  Sessions: number;
};

// Sample data generation
const generateData = (): ChartData[] => {
  const dates = [
    "Mar 30",
    "Mar 31",
    "Apr 01",
    "Apr 02",
    "Apr 03",
    "Apr 04",
    "Apr 05",
    "Apr 06",
    "Apr 07",
    "Apr 08",
    "Apr 09",
    "Apr 10",
    "Apr 11",
    "Apr 12",
    "Apr 13",
    "Apr 14",
    "Apr 15",
    "Apr 16",
    "Apr 17",
    "Apr 18",
    "Apr 19",
    "Apr 20",
    "Apr 21",
    "Apr 22",
    "Apr 23",
    "Apr 24",
    "Apr 25",
    "Apr 26",
    "Apr 27",
    "Apr 28",
    "Apr 29",
  ];

  const usersData = [
    130, 165, 170, 205, 200, 170, 160, 150, 170, 270, 180, 170, 180, 165, 135,
    170, 150, 140, 130, 105, 130, 135, 140, 130, 165, 140, 105, 160, 170, 25,
  ];
  const sessionsData = [
    95, 110, 115, 110, 135, 120, 115, 105, 170, 125, 125, 115, 100, 85, 100,
    110, 100, 95, 75, 75, 85, 95, 100, 100, 75, 75, 110, 75, 20,
  ];

  return dates.map((date, index) => ({
    name: date,
    Users: usersData[index] || 0,
    Sessions: sessionsData[index] || 0,
  }));
};

const CustomTooltip: React.FC<TooltipProps<ValueType, NameType>> = ({
  active,
  payload,
  label,
}) => {
  if (active && payload && payload.length) {
    return (
      <div className="plugin-tooltip-container">
        <div className="plugin-tooltip-label">{label}</div>
        {payload.map((entry, index) => (
          <div key={`tooltip-${index}`} className="plugin-tooltip-data">
            <div
              className="plugin-tooltip-color"
              style={{ backgroundColor: entry.color || "#fff" }}
            />
            <span className="plugin-tooltip-text">
              {entry.name}: {entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const GlobeIcon: React.FC = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="white"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="...svg path here..." />
  </svg>
);

// Main component
const UsersAndSessionsChart: React.FC = () => {
  const data = generateData();

  return (
    <div className="plugin-download-chart-container">
      <div className="plugin-download-chart-title">
        <span className="plugin-download-chart-globe">
          <GlobeIcon />
        </span>
        Plugins download
      </div>
      <ResponsiveContainer width="100%" height="90%">
        <AreaChart
          data={data}
          margin={{ top: 5, right: 30, left: -20, bottom: 5 }}
        >
          <defs>
            <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#d4af37" stopOpacity={0.6} />
              <stop offset="95%" stopColor="#d4af37" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2a9df4" stopOpacity={0.6} />
              <stop offset="95%" stopColor="#2a9df4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#a0aec0", fontSize: 12 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#a0aec0", fontSize: 12 }}
          />
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.1)" />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="Users"
            stroke="#d4af37"
            fillOpacity={1}
            fill="url(#colorUsers)"
          />
          <Area
            type="monotone"
            dataKey="Sessions"
            stroke="#2a9df4"
            fillOpacity={1}
            fill="url(#colorSessions)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default UsersAndSessionsChart;
