import type { AnalyzedPacket } from "../types/packet.js";

export interface NetworkConnection {
  id: string;

  sourceIP: string;
  destinationIP: string;

  sourcePort: number;
  destinationPort: number;

  transport: "TCP" | "UDP";
  application: string;

  packetCount: number;
  totalBytes: number;
}

export const getConnections = (
  packets: AnalyzedPacket[],
): NetworkConnection[] => {
  const connections = new Map<string, NetworkConnection>();

  for (const packet of packets) {
    // Only TCP and UDP packets can form port-based connections.
    if (
      packet.transport === "Unknown" ||
      packet.sourcePort === undefined ||
      packet.destinationPort === undefined
    ) {
      continue;
    }

    const sourceEndpoint = JSON.stringify([packet.sourceIP, packet.sourcePort]);

    const destinationEndpoint = JSON.stringify([
      packet.destinationIP,
      packet.destinationPort,
    ]);

    // Normalize endpoints to support bidirectional connections.
    const endpoints = [sourceEndpoint, destinationEndpoint].sort();

    const id = JSON.stringify([packet.transport, ...endpoints]);

    const existing = connections.get(id);

    if (existing) {
      existing.packetCount++;
      existing.totalBytes += packet.packetSize;

      if (
        existing.application === "Unknown" &&
        packet.application !== "Unknown"
      ) {
        existing.application = packet.application;
      } else if (
        existing.application !== "Unknown" &&
        packet.application !== "Unknown" &&
        existing.application !== packet.application &&
        existing.application !== "Multiple"
      ) {
        existing.application = "Multiple";
      }

      continue;
    }

    connections.set(id, {
      id,

      // Preserve the direction of the first observed packet.
      sourceIP: packet.sourceIP,
      destinationIP: packet.destinationIP,

      sourcePort: packet.sourcePort,
      destinationPort: packet.destinationPort,

      transport: packet.transport,
      application: packet.application,

      packetCount: 1,
      totalBytes: packet.packetSize,
    });
  }

  return Array.from(connections.values()).sort(
    (a, b) => b.packetCount - a.packetCount,
  );
};
