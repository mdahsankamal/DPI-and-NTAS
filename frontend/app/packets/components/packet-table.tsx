import React, { useState } from "react";
import type { Packet } from "@/app/types/packet";
import { Search } from "lucide-react";

interface PacketTableProps {
  packets: Packet[];
}

function PacketTable({ packets }: PacketTableProps) {
  const [search, setSearch] = useState("");
  const [protocol, setProtocol] = useState("ALL");

  const filteredPackets = packets.filter((packet) => {
    const matchesSearch =
      packet.sourceIP.toLowerCase().includes(search.toLowerCase()) ||
      packet.destinationIP.toLowerCase().includes(search.toLowerCase()) ||
      packet.application.toLowerCase().includes(search.toLowerCase()) ||
      packet.sourcePort?.toString().includes(search) ||
      packet.destinationPort?.toString().includes(search);

    const matchesProtocol = protocol === "ALL" || packet.transport === protocol;

    return matchesSearch && matchesProtocol;
  });

  return (
    <div className="rounded-xl border overflow-hidden">
      <div className="p-5 border-b">
        <h2 className="text-lg font-semibold">Captured Packets</h2>
        <p className="text-sm text-muted-foreground">
          Inspect individual network packets
        </p>
      </div>

      <div className="p-4 border-b flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

          <input
            type="text"
            placeholder="Search IP, port or application..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border bg-background py-2 pl-10 pr-3 text-sm"
          />
        </div>

        <select
          value={protocol}
          onChange={(e) => setProtocol(e.target.value)}
          className="rounded-lg border bg-background px-3 py-2 text-sm"
        >
          <option value="ALL">All Protocols</option>
          <option value="TCP">TCP</option>
          <option value="UDP">UDP</option>
          <option value="Unknown">Unknown</option>
        </select>

        <button
          onClick={() => {
            setSearch("");
            setProtocol("ALL");
          }}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
        >
          Reset
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/50">
            <tr>
              <th className="p-4">#</th>
              <th className="p-4">Source IP</th>
              <th className="p-4">Destination IP</th>
              <th className="p-4">Source Port</th>
              <th className="p-4">Destination Port</th>
              <th className="p-4">Transport</th>
              <th className="p-4">Application</th>
              <th className="p-4">Size</th>
            </tr>
          </thead>

          <tbody>
            {filteredPackets.map((packet) => (
              <tr
                key={packet.packetNumber}
                className="border-t hover:bg-muted/40 transition-colors"
              >
                <td className="p-4">{packet.packetNumber}</td>
                <td className="p-4 font-mono">{packet.sourceIP}</td>
                <td className="p-4 font-mono">{packet.destinationIP}</td>
                <td className="p-4">{packet.sourcePort ?? "-"}</td>
                <td className="p-4">{packet.destinationPort ?? "-"}</td>
                <td className="p-4">{packet.transport}</td>
                <td className="p-4">{packet.application}</td>
                <td className="p-4">{packet.packetSize} B</td>
              </tr>
            ))}

            {filteredPackets.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="p-8 text-center text-muted-foreground"
                >
                  No packets found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PacketTable;
