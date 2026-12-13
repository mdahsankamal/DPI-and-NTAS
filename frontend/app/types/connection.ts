import { TransportProtocol } from "./packet";

export interface Connection {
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
