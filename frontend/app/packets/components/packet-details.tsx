"use client";

import React, { useEffect, useState } from "react";
import type { Packet } from "@/app/types/packet";
import {
  X,
  Copy,
  Check,
  Network,
  ArrowUpRight,
  ArrowDownLeft,
  Database,
  Hash,
  Layers,
  HardDrive,
} from "lucide-react";

interface PacketDetailsProps {
  packet: Packet | null;
  onClose: () => void;
}

function PacketDetails({ packet, onClose }: PacketDetailsProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  // Reset closing state whenever a packet is opened.
  useEffect(() => {
    if (packet) {
      setIsClosing(false);
    }
  }, [packet]);

  // Close animation handler
  const handleClose = () => {
    if (isClosing) return;

    setIsClosing(true);

    window.setTimeout(() => {
      onClose();
    }, 300);
  };

  // Escape key support
  useEffect(() => {
    if (!packet) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [packet, isClosing]);

  if (!packet) return null;

  const copyValue = async (label: string, value: string | number) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      console.error("Unable to copy value");
    }
  };

  const transport = packet.transport?.toUpperCase();

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
        isClosing ? "opacity-0" : "opacity-100"
      }`}
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="packet-details-title"
        className={`flex h-full w-full max-w-lg flex-col overflow-hidden border-l bg-background shadow-2xl transition-transform duration-300 ease-in-out ${
          isClosing ? "translate-x-full" : "translate-x-0"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b p-5">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <Network size={20} />
            </div>

            <div>
              <h2 id="packet-details-title" className="text-lg font-semibold">
                Packet Details
              </h2>

              <p className="text-xs text-muted-foreground">
                Network traffic inspection
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            aria-label="Close packet details"
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X size={20} />
          </button>
        </div>

        {/* Packet Summary */}
        <div className="border-b bg-muted/30 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">PACKET NUMBER</p>

              <h3 className="mt-1 text-2xl font-bold">
                #{packet.packetNumber}
              </h3>
            </div>

            <div className="flex flex-col items-end gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  transport === "TCP"
                    ? "bg-green-500/10 text-green-600"
                    : transport === "UDP"
                      ? "bg-blue-500/10 text-blue-600"
                      : "bg-yellow-500/10 text-yellow-600"
                }`}
              >
                {transport || "UNKNOWN"}
              </span>

              <span className="text-xs text-muted-foreground">
                {packet.packetSize} bytes
              </span>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {/* General Information */}
          <section>
            <SectionHeading
              icon={<Database size={17} />}
              title="General Information"
            />

            <div className="mt-3 rounded-xl border p-4">
              <DetailRow
                label="Packet Number"
                value={packet.packetNumber}
                icon={<Hash size={15} />}
              />

              <DetailRow
                label="Packet Size"
                value={`${packet.packetSize} bytes`}
                icon={<HardDrive size={15} />}
              />

              <DetailRow
                label="Transport Protocol"
                value={packet.transport || "Unknown"}
                icon={<Layers size={15} />}
              />

              <DetailRow
                label="Application Protocol"
                value={packet.application || "Unknown"}
                last
              />
            </div>
          </section>

          {/* Source */}
          <section>
            <SectionHeading icon={<ArrowUpRight size={17} />} title="Source" />

            <div className="mt-3 rounded-xl border p-4">
              <DetailRow
                label="Source IP"
                value={packet.sourceIP}
                copy
                copied={copied === "sourceIP"}
                onCopy={() => copyValue("sourceIP", packet.sourceIP)}
              />

              <DetailRow
                label="Source Port"
                value={packet.sourcePort ?? "-"}
                copy={packet.sourcePort != null}
                copied={copied === "sourcePort"}
                onCopy={() => copyValue("sourcePort", packet.sourcePort!)}
                last
              />
            </div>
          </section>

          {/* Destination */}
          <section>
            <SectionHeading
              icon={<ArrowDownLeft size={17} />}
              title="Destination"
            />

            <div className="mt-3 rounded-xl border p-4">
              <DetailRow
                label="Destination IP"
                value={packet.destinationIP}
                copy
                copied={copied === "destinationIP"}
                onCopy={() => copyValue("destinationIP", packet.destinationIP)}
              />

              <DetailRow
                label="Destination Port"
                value={packet.destinationPort ?? "-"}
                copy={packet.destinationPort != null}
                copied={copied === "destinationPort"}
                onCopy={() =>
                  copyValue("destinationPort", packet.destinationPort!)
                }
                last
              />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="border-t bg-muted/20 px-5 py-3">
          <p className="text-center text-xs text-muted-foreground">
            Deep Packet Inspection Dashboard
          </p>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground">{icon}</span>
      <h3 className="text-sm font-semibold">{title}</h3>
    </div>
  );
}

function DetailRow({
  label,
  value,
  icon,
  copy = false,
  copied = false,
  onCopy,
  last = false,
}: {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  copy?: boolean;
  copied?: boolean;
  onCopy?: () => void;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 py-3 ${
        last ? "" : "border-b"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        {icon && <span className="text-muted-foreground">{icon}</span>}

        <span className="text-sm text-muted-foreground">{label}</span>
      </div>

      <div className="flex min-w-0 items-center gap-2">
        <span className="break-all text-right text-sm font-medium">
          {value}
        </span>

        {copy && (
          <button
            onClick={onCopy}
            aria-label={`Copy ${label}`}
            title={`Copy ${label}`}
            className="shrink-0 rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            {copied ? (
              <Check size={14} className="text-green-500" />
            ) : (
              <Copy size={14} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export default PacketDetails;
