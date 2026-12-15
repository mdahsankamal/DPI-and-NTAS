"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getPackets } from "@/api/stats";
import type { Packet } from "@/app/types/packet";
import {
  Activity,
  Layers,
  Network,
  RefreshCw,
  Search,
  Wifi,
  AlertCircle,
} from "lucide-react";

interface ProtocolStats {
  name: string;
  packetCount: number;
  totalBytes: number;
  percentage: number;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function Protocols() {
  const [packets, setPackets] = useState<Packet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchPackets = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getPackets();
      setPackets(response.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load protocol statistics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackets();
  }, []);

  const protocolStats = useMemo<ProtocolStats[]>(() => {
    const grouped: Record<string, { count: number; bytes: number }> = {};

    packets.forEach((packet) => {
      const name = packet.application || "Unknown";

      if (!grouped[name]) {
        grouped[name] = { count: 0, bytes: 0 };
      }

      grouped[name].count += 1;
      grouped[name].bytes += packet.packetSize;
    });

    return Object.entries(grouped)
      .map(([name, stats]) => ({
        name,
        packetCount: stats.count,
        totalBytes: stats.bytes,
        percentage: packets.length ? (stats.count / packets.length) * 100 : 0,
      }))
      .sort((a, b) => b.packetCount - a.packetCount);
  }, [packets]);

  const filteredProtocols = protocolStats.filter((protocol) =>
    protocol.name.toLowerCase().includes(search.toLowerCase()),
  );

  const tcpPackets = packets.filter((p) => p.transport === "TCP").length;
  const udpPackets = packets.filter((p) => p.transport === "UDP").length;
  const unknownPackets = packets.filter(
    (p) => p.transport === "Unknown",
  ).length;

  const totalBytes = packets.reduce(
    (total, packet) => total + packet.packetSize,
    0,
  );

  const cards = [
    {
      title: "Detected Protocols",
      value: protocolStats.length,
      icon: Layers,
      color: "text-blue-500",
    },
    {
      title: "Total Packets",
      value: packets.length,
      icon: Activity,
      color: "text-emerald-500",
    },
    {
      title: "TCP Packets",
      value: tcpPackets,
      icon: Network,
      color: "text-emerald-500",
    },
    {
      title: "UDP Packets",
      value: udpPackets,
      icon: Wifi,
      color: "text-blue-500",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center text-muted-foreground">
        Loading protocol statistics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 text-muted-foreground">
        <AlertCircle size={32} className="text-destructive" />
        <p>{error}</p>
        <button
          onClick={fetchPackets}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold">Protocol Analysis</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Analyze detected application protocols and network traffic.
          </p>
        </div>

        <button
          onClick={fetchPackets}
          className="flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm transition-colors hover:bg-muted"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div key={card.title} className="rounded-xl border p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{card.title}</p>
                <Icon size={20} className={card.color} />
              </div>

              <p className="mt-3 text-2xl font-semibold">
                {card.value.toLocaleString()}
              </p>
            </div>
          );
        })}
      </div>

      {/* Distribution */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Application Distribution */}
        <div className="rounded-xl border p-5">
          <h2 className="text-base font-semibold">
            Application Protocol Distribution
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Packet distribution across detected protocols.
          </p>

          <div className="mt-6 space-y-5">
            {protocolStats.slice(0, 6).map((protocol) => (
              <div key={protocol.name}>
                <div className="mb-2 flex justify-between text-sm">
                  <span>{protocol.name}</span>
                  <span className="text-muted-foreground">
                    {protocol.percentage.toFixed(1)}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-blue-500"
                    style={{ width: `${protocol.percentage}%` }}
                  />
                </div>
              </div>
            ))}

            {protocolStats.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No protocol data available.
              </p>
            )}
          </div>
        </div>

        {/* Transport Distribution */}
        <div className="rounded-xl border p-5">
          <h2 className="text-base font-semibold">
            Transport Protocol Distribution
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Distribution between TCP and UDP traffic.
          </p>

          {[
            {
              name: "TCP",
              count: tcpPackets,
              color: "bg-emerald-500",
            },
            {
              name: "UDP",
              count: udpPackets,
              color: "bg-blue-500",
            },
            {
              name: "Unknown",
              count: unknownPackets,
              color: "bg-yellow-500",
            },
          ].map((protocol) => {
            const percentage = packets.length
              ? (protocol.count / packets.length) * 100
              : 0;

            return (
              <div key={protocol.name} className="mt-6">
                <div className="mb-2 flex justify-between text-sm">
                  <span>{protocol.name}</span>
                  <span className="text-muted-foreground">
                    {protocol.count} packets ({percentage.toFixed(1)}%)
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${protocol.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}

          <div className="mt-8 border-t pt-5">
            <p className="text-sm text-muted-foreground">
              Total Traffic Analyzed
            </p>
            <p className="mt-2 text-2xl font-semibold">
              {formatBytes(totalBytes)}
            </p>
          </div>
        </div>
      </div>

      {/* Protocol Statistics */}
      <div className="overflow-hidden rounded-xl border">
        <div className="flex flex-col justify-between gap-4 border-b p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold">Protocol Statistics</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Detailed breakdown of detected application protocols.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

            <input
              type="text"
              placeholder="Search protocols..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border bg-background py-2 pl-10 pr-3 text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-4">Protocol</th>
                <th className="p-4">Packets</th>
                <th className="p-4">Total Data</th>
                <th className="p-4">Distribution</th>
              </tr>
            </thead>

            <tbody>
              {filteredProtocols.map((protocol) => (
                <tr
                  key={protocol.name}
                  className="border-t transition-colors hover:bg-muted/40"
                >
                  <td className="p-4 font-medium">
                    <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
                      {protocol.name}
                    </span>
                  </td>

                  <td className="p-4">
                    {protocol.packetCount.toLocaleString()}
                  </td>

                  <td className="p-4">{formatBytes(protocol.totalBytes)}</td>

                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-blue-500"
                          style={{
                            width: `${protocol.percentage}%`,
                          }}
                        />
                      </div>

                      <span className="text-muted-foreground">
                        {protocol.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredProtocols.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="p-8 text-center text-muted-foreground"
                  >
                    No protocols found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t p-4 text-sm text-muted-foreground">
          Showing {filteredProtocols.length} of {protocolStats.length} protocols
        </div>
      </div>
    </div>
  );
}

export default Protocols;
