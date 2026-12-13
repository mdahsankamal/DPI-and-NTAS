import React from "react";
import type { Packet } from "@/app/types/packet";
import { X } from "lucide-react";

interface PacketDetailsProps {
  packet: Packet | null;
  onClose: () => void;
}

function PacketDetails({ packet, onClose }: PacketDetailsProps) {
  if (!packet) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      onClick={onClose}
    >
      <div className="h-full w-full max-w-md overflow-y-auto bg-background border-l shadow-xl">
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h2 className="text-lg font-semibold">Packet Details</h2>
            <p className="text-sm text-muted-foreground">
              Packet #{packet.packetNumber}
            </p>
          </div>

          <button onClick={onClose} className="rounded-lg p-2 hover:bg-muted">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <section>
            <h3 className="font-semibold mb-3">General Information</h3>

            <div className="space-y-3">
              <Detail label="Packet Number" value={packet.packetNumber} />
              <Detail
                label="Packet Size"
                value={`${packet.packetSize} bytes`}
              />
              <Detail label="Transport" value={packet.transport} />
              <Detail label="Application" value={packet.application} />
            </div>
          </section>

          <section>
            <h3 className="font-semibold mb-3">Network Information</h3>

            <div className="space-y-3">
              <Detail label="Source IP" value={packet.sourceIP} />
              <Detail label="Destination IP" value={packet.destinationIP} />
              <Detail label="Source Port" value={packet.sourcePort ?? "-"} />
              <Detail
                label="Destination Port"
                value={packet.destinationPort ?? "-"}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between gap-4 border-b pb-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium break-all text-right">{value}</span>
    </div>
  );
}

export default PacketDetails;
