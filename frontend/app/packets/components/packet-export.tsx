import React from "react";
import type { Packet } from "@/app/types/packet";
import { Download, FileJson, FileSpreadsheet } from "lucide-react";

interface PacketExportProps {
  packets: Packet[];
}

function PacketExport({ packets }: PacketExportProps) {
  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
  };

  const exportJSON = () => {
    const content = JSON.stringify(packets, null, 2);

    downloadFile(content, "packets.json", "application/json");
  };

  const exportCSV = () => {
    const headers = [
      "Packet Number",
      "Source IP",
      "Destination IP",
      "Source Port",
      "Destination Port",
      "Transport",
      "Application",
      "Packet Size",
    ];

    const rows = packets.map((packet) => [
      packet.packetNumber,
      packet.sourceIP,
      packet.destinationIP,
      packet.sourcePort ?? "",
      packet.destinationPort ?? "",
      packet.transport,
      packet.application,
      packet.packetSize,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    downloadFile(csvContent, "packets.csv", "text/csv;charset=utf-8;");
  };

  return (
    <div className="flex gap-2">
      <button
        onClick={exportCSV}
        disabled={packets.length === 0}
        className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-40"
      >
        <FileSpreadsheet size={16} />
        Export CSV
      </button>

      <button
        onClick={exportJSON}
        disabled={packets.length === 0}
        className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-40"
      >
        <FileJson size={16} />
        Export JSON
      </button>
    </div>
  );
}

export default PacketExport;
