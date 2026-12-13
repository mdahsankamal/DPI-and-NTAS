"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { Packet } from "@/app/types/packet";

interface ProtocolDistributionProps {
  packets: Packet[];
}

const PROTOCOL_COLORS = {
  TCP: "#2696E8",
  UDP: "#16B88A",
  Unknown: "#F59E0B",
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes.toFixed(0)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ProtocolDistribution({
  packets,
}: ProtocolDistributionProps) {
  const protocols = ["TCP", "UDP", "Unknown"] as const;

  const data = protocols.map((protocol) => {
    const matchingPackets = packets.filter(
      (packet) => packet.transport === protocol,
    );

    const bytes = matchingPackets.reduce(
      (total, packet) => total + packet.packetSize,
      0,
    );

    return {
      protocol,
      packets: matchingPackets.length,
      bytes,
      color: PROTOCOL_COLORS[protocol],
    };
  });

  const totalPackets = packets.length;
  const totalBytes = data.reduce((total, item) => total + item.bytes, 0);

  return (
    <div className="rounded-xl border bg-card">
      {/* Header */}
      <div className="p-5">
        <h2 className="text-lg font-semibold">Protocol Distribution</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Traffic volume distributed across transport protocols
        </p>
      </div>

      {/* Chart */}
      <div className="px-5 pb-5">
        {totalPackets === 0 ? (
          <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
            No protocol data available
          </div>
        ) : (
          <>
            <div className="relative h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="bytes"
                    nameKey="protocol"
                    cx="50%"
                    cy="50%"
                    innerRadius={75}
                    outerRadius={105}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {data.map((entry) => (
                      <Cell key={entry.protocol} fill={entry.color} />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(value, name) => [
                      formatBytes(Number(value)),
                      `${String(name)} Traffic`,
                    ]}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: "10px",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Label */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold tabular-nums">
                  {totalPackets}
                </span>
                <span className="text-xs text-muted-foreground">
                  Total Packets
                </span>
              </div>
            </div>

            {/* Protocol Legend */}
            <div className="mt-4 space-y-4">
              {data.map((item) => {
                const percentage =
                  totalBytes > 0 ? (item.bytes / totalBytes) * 100 : 0;

                return (
                  <div
                    key={item.protocol}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />

                      <div className="min-w-0">
                        <p className="text-sm font-medium">{item.protocol}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.packets} packets
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-medium tabular-nums">
                        {formatBytes(item.bytes)}
                      </p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {percentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
