export type TransportProtocol = "TCP" | "UDP" | "Unknown";

export interface Packet {
  packetNumber: number;
  sourceIP: string;
  destinationIP: string;
  sourcePort?: number;
  destinationPort?: number;
  transport: TransportProtocol;
  application: string;
  packetSize: number;
}
