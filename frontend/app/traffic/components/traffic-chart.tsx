"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { Packet } from "@/app/types/packet";

interface TrafficChartProps {
  packets: Packet[];
}

interface TrafficPoint {
  timestamp: number;
  bytes: number;
}

function normalizeTimestamp(timestamp: number): number {
  // PCAP timestamps may be Unix seconds or milliseconds.
  return timestamp < 1e12 ? timestamp * 1000 : timestamp;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes.toFixed(0)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function generateTrafficData(packets: Packet[]): TrafficPoint[] {
  if (packets.length === 0) return [];

  console.log("RAW PACKET TIMESTAMP:", packets[0].timestamp);
  console.log("TIMESTAMP TYPE:", typeof packets[0].timestamp);
  console.log(
    "CONVERTED DATE:",
    new Date(normalizeTimestamp(packets[0].timestamp)).toString(),
  );

  const sortedPackets = packets
    .map((packet) => ({
      timestamp: normalizeTimestamp(packet.timestamp),
      packetSize: packet.packetSize,
    }))
    .filter(
      (packet) =>
        Number.isFinite(packet.timestamp) &&
        Number.isFinite(packet.packetSize) &&
        packet.packetSize >= 0,
    )
    .sort((a, b) => a.timestamp - b.timestamp);

  if (sortedPackets.length === 0) return [];

  const startTime = sortedPackets[0].timestamp;
  const endTime = sortedPackets[sortedPackets.length - 1].timestamp;

  // Keep the chart readable with approximately 30 intervals.
  const duration = endTime - startTime;
  const interval = Math.max(1000, Math.ceil(duration / 30 / 1000) * 1000);

  const buckets = new Map<number, number>();

  sortedPackets.forEach((packet) => {
    const bucketTime =
      startTime +
      Math.floor((packet.timestamp - startTime) / interval) * interval;

    buckets.set(bucketTime, (buckets.get(bucketTime) ?? 0) + packet.packetSize);
  });

  return Array.from(buckets.entries())
    .map(([timestamp, bytes]) => ({ timestamp, bytes }))
    .sort((a, b) => a.timestamp - b.timestamp);
}

export default function TrafficChart({ packets }: TrafficChartProps) {
  const data = generateTrafficData(packets);

  return (
    <div className="rounded-xl border bg-card">
      <div className="p-5">
        <h2 className="text-lg font-semibold">Traffic Over Time</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Network traffic volume throughout the capture
        </p>
      </div>

      <div className="px-3 pb-5 sm:px-5">
        {data.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">
            No timestamp data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart
              data={data}
              margin={{ top: 10, right: 12, left: 8, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="currentColor"
                opacity={0.12}
              />

              <XAxis
                dataKey="timestamp"
                tickFormatter={formatTime}
                tick={{ fontSize: 11, fill: "currentColor" }}
                tickLine={false}
                axisLine={false}
                minTickGap={35}
              />

              <YAxis
                tickFormatter={formatBytes}
                tick={{ fontSize: 11, fill: "currentColor" }}
                tickLine={false}
                axisLine={false}
                width={65}
              />

              <Tooltip
                labelFormatter={(value) =>
                  new Date(Number(value)).toLocaleString()
                }
                formatter={(value) => [formatBytes(Number(value)), "Traffic"]}
                contentStyle={{
                  backgroundColor: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
              />

              <Line
                type="monotone"
                dataKey="bytes"
                name="Traffic"
                stroke="#2696E8"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
