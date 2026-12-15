"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  X,
  Network,
  Activity,
  Database,
} from "lucide-react";

import type { Connection } from "@/app/types/connection";
import { getConnections } from "@/api/connections";

function Connections() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [protocol, setProtocol] = useState("ALL");

  const [selectedConnection, setSelectedConnection] =
    useState<Connection | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Fetch connections from backend
  const fetchConnections = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getConnections();

      setConnections(response.data);
    } catch (err) {
      console.error("Failed to fetch connections:", err);
      setError("Unable to load connections. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConnections();
  }, [fetchConnections]);

  // Search and protocol filtering
  const filteredConnections = useMemo(() => {
    return connections.filter((connection) => {
      const query = search.toLowerCase();

      const matchesSearch = [
        connection.sourceIP,
        connection.destinationIP,
        connection.sourcePort,
        connection.destinationPort,
        connection.transport,
        connection.application,
        connection.packetCount,
        connection.totalBytes,
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query),
      );

      const matchesProtocol =
        protocol === "ALL" || connection.transport === protocol;

      return matchesSearch && matchesProtocol;
    });
  }, [connections, search, protocol]);

  // Summary statistics
  const totalConnections = connections.length;

  const tcpConnections = connections.filter(
    (connection) => connection.transport === "TCP",
  ).length;

  const udpConnections = connections.filter(
    (connection) => connection.transport === "UDP",
  ).length;

  const totalBytes = connections.reduce(
    (total, connection) => total + connection.totalBytes,
    0,
  );

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredConnections.length / pageSize),
  );

  const startIndex = (currentPage - 1) * pageSize;

  const paginatedConnections = filteredConnections.slice(
    startIndex,
    startIndex + pageSize,
  );

  // Reset pagination when filters change
  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleProtocol = (value: string) => {
    setProtocol(value);
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setProtocol("ALL");
    setCurrentPage(1);
  };

  return (
    <div className="p-4 sm:p-5 lg:p-6 space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Connections</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor network connections and traffic statistics
          </p>
        </div>

        <button
          onClick={fetchConnections}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Connections"
          value={totalConnections}
          icon={<Network size={20} />}
        />

        <StatCard
          title="TCP Connections"
          value={tcpConnections}
          icon={<Activity size={20} />}
        />

        <StatCard
          title="UDP Connections"
          value={udpConnections}
          icon={<Database size={20} />}
        />

        <StatCard
          title="Total Data"
          value={formatBytes(totalBytes)}
          icon={<Database size={20} />}
        />
      </div>

      {/* Connections Table */}
      <div className="rounded-xl border overflow-hidden">
        <div className="p-5 border-b">
          <h2 className="text-lg font-semibold">Network Connections</h2>

          <p className="text-sm text-muted-foreground">
            View and inspect grouped network traffic
          </p>
        </div>

        {/* Search and Filters */}
        <div className="p-4 border-b flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

            <input
              type="text"
              placeholder="Search IP, port or application..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full rounded-lg border bg-background py-2 pl-10 pr-3 text-sm"
            />
          </div>

          <select
            value={protocol}
            onChange={(e) => handleProtocol(e.target.value)}
            className="rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <option value="ALL">All Protocols</option>
            <option value="TCP">TCP</option>
            <option value="UDP">UDP</option>
          </select>

          <button
            onClick={resetFilters}
            className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
          >
            Reset
          </button>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="p-12 text-center text-muted-foreground">
            <RefreshCw className="animate-spin mx-auto mb-3" size={24} />
            Loading connections...
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <p className="text-sm text-red-500 mb-4">{error}</p>

            <button
              onClick={fetchConnections}
              className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* Connections Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-4">Source</th>
                    <th className="p-4">Destination</th>
                    <th className="p-4">Transport</th>
                    <th className="p-4">Application</th>
                    <th className="p-4">Packets</th>
                    <th className="p-4">Data Transferred</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedConnections.map((connection) => (
                    <tr
                      key={connection.id}
                      onClick={() => setSelectedConnection(connection)}
                      className="cursor-pointer border-t hover:bg-muted/40 transition-colors"
                    >
                      <td className="p-4">
                        <div className="font-mono text-xs whitespace-nowrap">
                          {connection.sourceIP}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Port: {connection.sourcePort}
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="font-mono text-xs whitespace-nowrap">
                          {connection.destinationIP}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          Port: {connection.destinationPort}
                        </div>
                      </td>

                      <td className="p-4">
                        <ProtocolBadge protocol={connection.transport} />
                      </td>

                      <td className="p-4">
                        <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
                          {connection.application}
                        </span>
                      </td>

                      <td className="p-4 tabular-nums">
                        {connection.packetCount}
                      </td>

                      <td className="p-4 tabular-nums whitespace-nowrap">
                        {formatBytes(connection.totalBytes)}
                      </td>
                    </tr>
                  ))}

                  {filteredConnections.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-muted-foreground"
                      >
                        No connections found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t">
              <div className="text-sm text-muted-foreground">
                Showing {filteredConnections.length === 0 ? 0 : startIndex + 1}{" "}
                to {Math.min(startIndex + pageSize, filteredConnections.length)}{" "}
                of {filteredConnections.length} connections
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

                <span className="text-sm whitespace-nowrap">
                  {currentPage} / {totalPages}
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
          </>
        )}
      </div>

      {/* Connection Details */}
      <ConnectionDetails
        connection={selectedConnection}
        onClose={() => setSelectedConnection(null)}
      />
    </div>
  );
}

// Summary Card
function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className="text-muted-foreground">{icon}</div>
      </div>

      <h3 className="text-2xl font-bold mt-3 tabular-nums">{value}</h3>
    </div>
  );
}

// Protocol Badge
function ProtocolBadge({ protocol }: { protocol: string }) {
  const styles: Record<string, string> = {
    TCP: "bg-emerald-500/10 text-emerald-500",
    UDP: "bg-blue-500/10 text-blue-500",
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

// Format Bytes
function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Connection Details Modal
function ConnectionDetails({
  connection,
  onClose,
}: {
  connection: Connection | null;
  onClose: () => void;
}) {
  if (!connection) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border bg-background shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h2 className="text-lg font-semibold">Connection Details</h2>
            <p className="text-sm text-muted-foreground">
              Network connection information
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-muted"
            aria-label="Close connection details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <DetailRow label="Source IP" value={connection.sourceIP} />

          <DetailRow label="Source Port" value={connection.sourcePort} />

          <DetailRow label="Destination IP" value={connection.destinationIP} />

          <DetailRow
            label="Destination Port"
            value={connection.destinationPort}
          />

          <DetailRow label="Transport Protocol" value={connection.transport} />

          <DetailRow
            label="Application Protocol"
            value={connection.application}
          />

          <DetailRow label="Total Packets" value={connection.packetCount} />

          <DetailRow
            label="Total Data"
            value={formatBytes(connection.totalBytes)}
          />
        </div>

        <div className="border-t p-4 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Reusable Detail Row
function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b pb-3 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>

      <span className="text-sm font-medium font-mono break-all">{value}</span>
    </div>
  );
}

export default Connections;
