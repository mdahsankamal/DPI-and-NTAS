"use client";

import { useEffect, useState } from "react";
// import PacketStats from "./components/packet-stats";
import type { Packet } from "@/app/types/packet";
import PacketStats from "./components/packets-stats";
import { getPackets } from "@/api/stats";
import PacketTable from "./components/packet-table";

export default function PacketsPage() {
  const [packets, setPackets] = useState<Packet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPackets = async () => {
      try {
        const res = await getPackets();

        setPackets(res.data);
      } catch (error) {
        console.error("Failed to fetch packets:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPackets();
  }, []);

  if (loading) return <p>Loading packets...</p>;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Packet Explorer</h1>

      <PacketStats packets={packets} />
      <PacketTable packets={packets} />
    </div>
  );
}
