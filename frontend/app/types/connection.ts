import { TransportProtocol } from "./packet";

export interface Connection {
  id: string;

  sourceIP: string;
  destinationIP: string;

  sourcePort?: number;
  destinationPort?: number;

  transport: TransportProtocol;
  application: string;

  packetCount: number;
  totalBytes: number;

  firstSeen: number;
  lastSeen: number;
}
