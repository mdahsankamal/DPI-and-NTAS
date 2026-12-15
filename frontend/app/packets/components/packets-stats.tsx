import { Packet } from "@/app/types/packet";
import React from "react";

interface PacketStatsProps {
  packets: Packet[];
}

function PacketStats({ packets }: PacketStatsProps) {
  const totalPackets = packets.length;

  const tcpPackets = packets.filter(
    (packet) => packet.transport === "TCP",
  ).length;

  const udpPackets = packets.filter(
    (packet) => packet.transport === "UDP",
  ).length;

  const unknownPackets = packets.filter(
    (packet) => packet.transport === "Unknown",
  ).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard title="Total Packets" value={totalPackets} />
      <StatCard title="TCP Packets" value={tcpPackets} />
      <StatCard title="UDP Packets" value={udpPackets} />
      <StatCard title="Unknown Packets" value={unknownPackets} />
    </div>
  );
}

const StatCard = ({ title, value }: { title: string; value: number }) => {
  return (
    <div className="rounded-xl border p-5">
      <p className="text-sm text-muted-foreground">{title}</p>
      <h2 className="text-3xl font-bold mt-2">{value}</h2>
    </div>
  );
};

export default PacketStats;
