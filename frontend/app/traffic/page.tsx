"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Database, Network, Gauge, RefreshCw } from "lucide-react";

import type { Packet } from "@/app/types/packet";
import { getPackets } from "@/api/stats";
import TrafficChart from "./components/traffic-chart";

export default function Traffic() {
  const [packets, setPackets] = useState<Packet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPackets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getPackets();
      setPackets(response.data);
    } catch (err) {
      console.error("Failed to fetch traffic:", err);
      setError("Unable to load traffic data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPackets();
  }, [fetchPackets]);

  const totalBytes = packets.reduce(
    (total, packet) => total + packet.packetSize,
    0,
  );

  const tcpBytes = packets
    .filter((packet) => packet.transport === "TCP")
    .reduce((total, packet) => total + packet.packetSize, 0);

  const udpBytes = packets
    .filter((packet) => packet.transport === "UDP")
    .reduce((total, packet) => total + packet.packetSize, 0);

  const averagePacketSize =
    packets.length > 0 ? totalBytes / packets.length : 0;

  if (loading) {
    return <p className="p-6">Loading traffic...</p>;
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-500 mb-4">{error}</p>
        <button
          onClick={fetchPackets}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 lg:p-6 space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Traffic</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor network traffic volume and distribution
          </p>
        </div>

        <button
          onClick={fetchPackets}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Traffic Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Traffic"
          value={formatBytes(totalBytes)}
          icon={<Database size={20} />}
        />

        <StatCard
          title="TCP Traffic"
          value={formatBytes(tcpBytes)}
          icon={<Network size={20} />}
        />

        <StatCard
          title="UDP Traffic"
          value={formatBytes(udpBytes)}
          icon={<Activity size={20} />}
        />

        <StatCard
          title="Average Packet Size"
          value={formatBytes(averagePacketSize)}
          icon={<Gauge size={20} />}
        />
      </div>

      {/* Traffic Over Time */}
      <TrafficChart packets={packets} />
      {/* Protocol Distribution */}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className="text-muted-foreground">{icon}</div>
      </div>

      <h3 className="text-2xl font-bold mt-3 tabular-nums">{value}</h3>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes.toFixed(0)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
