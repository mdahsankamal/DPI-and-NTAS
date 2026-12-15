import React, { useState } from "react";
import type { Packet } from "@/app/types/packet";
import { Search } from "lucide-react";
import PacketDetails from "./packet-details";
import PacketExport from "./packet-export";

interface PacketTableProps {
  packets: Packet[];
}

function PacketTable({ packets }: PacketTableProps) {
  const [search, setSearch] = useState("");
  const [protocol, setProtocol] = useState("ALL");
  const [selectedPacket, setSelectedPacket] = useState<Packet | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredPackets = packets.filter((packet) => {
    const query = search.toLowerCase();

    const matchesSearch = [
      packet.packetNumber,
      packet.sourceIP,
      packet.destinationIP,
      packet.sourcePort,
      packet.destinationPort,
      packet.transport,
      packet.application,
      packet.packetSize,
    ].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(query),
    );
    const matchesProtocol = protocol === "ALL" || packet.transport === protocol;

    return matchesSearch && matchesProtocol;
  });

  const totalPages = Math.ceil(filteredPackets.length / pageSize);

  const startIndex = (currentPage - 1) * pageSize;

  const paginatedPackets = filteredPackets.slice(
    startIndex,
    startIndex + pageSize,
  );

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
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-lg border bg-background py-2 pl-10 pr-3 text-sm"
          />
        </div>

        <select
          value={protocol}
          onChange={(e) => {
            setProtocol(e.target.value);
            setCurrentPage(1);
          }}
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
            setCurrentPage(1);
          }}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
        >
          Reset
        </button>
        <PacketExport packets={filteredPackets} />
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
            {paginatedPackets.map((packet) => (
              <tr
                key={packet.packetNumber}
                onClick={() => setSelectedPacket(packet)}
                className="cursor-pointer border-t hover:bg-muted/40 transition-colors"
              >
                <td className="p-4">{packet.packetNumber}</td>
                <td className="p-4 font-mono">{packet.sourceIP}</td>
                <td className="p-4 font-mono">{packet.destinationIP}</td>
                <td className="p-4">{packet.sourcePort ?? "-"}</td>
                <td className="p-4">{packet.destinationPort ?? "-"}</td>
                <td className="p-4">
                  <ProtocolBadge protocol={packet.transport} />
                </td>

                <td className="p-4">
                  <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
                    {packet.application}
                  </span>
                </td>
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

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t">
        <div className="text-sm text-muted-foreground">
          Showing {filteredPackets.length === 0 ? 0 : startIndex + 1} to{" "}
          {Math.min(startIndex + pageSize, filteredPackets.length)} of{" "}
          {filteredPackets.length} packets
        </div>

        <div className="flex items-center gap-3">
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
            className="rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>

          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((prev) => prev - 1)}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-sm">
            {currentPage} / {Math.max(totalPages, 1)}
          </span>

          <button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((prev) => prev + 1)}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      <PacketDetails
        packet={selectedPacket}
        onClose={() => setSelectedPacket(null)}
      />
    </div>
  );
}

function ProtocolBadge({ protocol }: { protocol: string }) {
  const styles: Record<string, string> = {
    TCP: "bg-emerald-500/10 text-emerald-500",
    UDP: "bg-blue-500/10 text-blue-500",
    Unknown: "bg-yellow-500/10 text-yellow-500",
  };

  return (
    <span
      className={`rounded-md px-2 py-1 text-xs font-medium ${
        styles[protocol] || "bg-muted text-muted-foreground"
      }`}
    >
      {protocol}
    </span>
  );
}

export default PacketTable;
