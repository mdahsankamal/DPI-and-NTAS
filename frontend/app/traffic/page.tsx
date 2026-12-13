"use client";

import { FormEvent, useState } from "react";
import { LoaderCircle, Search } from "lucide-react";
import api from "@/api/axios";

interface HostLookupResult {
  ip: string;
  hostname: string | null;
  service: string | null;
}

export default function Traffic() {
  const [ipAddress, setIpAddress] = useState("");
  const [result, setResult] = useState<HostLookupResult | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const lookupAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setResult(null);
    setIsLoading(true);

    try {
      const response = await api.get<HostLookupResult>("/lookup", {
        params: { ip: ipAddress.trim() },
      });
      setResult(response.data);
    } catch (lookupError) {
      const message =
        typeof lookupError === "object" &&
        lookupError !== null &&
        "response" in lookupError &&
        typeof lookupError.response === "object" &&
        lookupError.response !== null &&
        "data" in lookupError.response &&
        typeof lookupError.response.data === "object" &&
        lookupError.response.data !== null &&
        "error" in lookupError.response.data &&
        typeof lookupError.response.data.error === "string"
          ? lookupError.response.data.error
          : "Could not reach the lookup service. Check that the backend is running.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6 md:p-8">
      <header>
        <p className="text-sm font-medium text-muted-foreground">
          Network intelligence
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          IP address lookup
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Check an IP address&apos;s reverse DNS hostname and identify
          recognizable Google, Facebook, or Instagram hostnames.
        </p>
      </header>

      <div className="rounded-xl border bg-card p-5 shadow-sm">
        <form
          className="flex flex-col gap-3 sm:flex-row"
          onSubmit={lookupAddress}
        >
          <label className="sr-only" htmlFor="ip-address">
            IP address
          </label>
          <input
            id="ip-address"
            className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            type="text"
            inputMode="text"
            autoComplete="off"
            placeholder="e.g. 8.8.8.8"
            value={ipAddress}
            onChange={(event) => setIpAddress(event.target.value)}
            required
          />
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={isLoading}
          >
            {isLoading ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="size-4" aria-hidden="true" />
            )}
            {isLoading ? "Looking up..." : "Look up IP"}
          </button>
        </form>

        {error && (
          <p className="mt-4 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {result && (
          <dl className="mt-5 grid gap-4 rounded-lg bg-muted/50 p-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                IP address
              </dt>
              <dd className="mt-1 break-all font-mono text-sm">{result.ip}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Reverse DNS hostname
              </dt>
              <dd className="mt-1 break-all text-sm">
                {result.hostname ?? "No hostname found"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Likely service
              </dt>
              <dd className="mt-1 text-sm font-medium">
                {result.service ?? "Unknown"}
              </dd>
            </div>
          </dl>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Service names are inferred from the reverse DNS hostname and may not
        identify a specific website. Large providers share IP addresses, and
        many IPs do not publish a reverse DNS record.
      </p>
    </section>
  );
}
