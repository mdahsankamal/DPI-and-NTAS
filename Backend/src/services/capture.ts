import { Readable } from "node:stream";
import PCAPNGParser from "pcap-ng-parser";

import { analyzePacket } from "../analyzer.js";
import type { AnalyzedPacket } from "../types/packet.js";

interface RawPacket {
  data: Buffer;
  timestamp: number;
}

interface PcapNgTimestampSettings {
  ticksPerSecond: number;
  offsetSeconds: bigint;
}

const isPcapNg = (data: Buffer): boolean =>
  data.length >= 4 &&
  data[0] === 0x0a &&
  data[1] === 0x0d &&
  data[2] === 0x0d &&
  data[3] === 0x0a;

const getClassicPcapByteOrder = (
  data: Buffer,
): {
  littleEndian: boolean;
  headerLength: number;
  nanoseconds: boolean;
} => {
  if (data.length < 24) {
    throw new Error("The capture file is too small to be a valid PCAP file.");
  }

  const magic = data.subarray(0, 4).toString("hex");

  switch (magic) {
    case "d4c3b2a1":
      return { littleEndian: true, headerLength: 24, nanoseconds: false };

    case "4d3cb2a1":
      return { littleEndian: true, headerLength: 24, nanoseconds: true };

    case "a1b2c3d4":
      return { littleEndian: false, headerLength: 24, nanoseconds: false };

    case "a1b23c4d":
      return { littleEndian: false, headerLength: 24, nanoseconds: true };

    default:
      throw new Error("Unsupported PCAP format.");
  }
};

const parseClassicPcap = (data: Buffer): RawPacket[] => {
  const { littleEndian, headerLength, nanoseconds } =
    getClassicPcapByteOrder(data);

  const readUInt32 = littleEndian
    ? (offset: number) => data.readUInt32LE(offset)
    : (offset: number) => data.readUInt32BE(offset);

  if (readUInt32(20) !== 1) {
    throw new Error("Only Ethernet capture files are supported.");
  }

  const packets: RawPacket[] = [];
  let offset = headerLength;

  while (offset < data.length) {
    if (data.length - offset < 16) {
      throw new Error("The PCAP file has an incomplete packet header.");
    }

    const timestampSeconds = readUInt32(offset);
    const timestampFraction = readUInt32(offset + 4);
    const capturedLength = readUInt32(offset + 8);

    const maxFraction = nanoseconds ? 1_000_000_000 : 1_000_000;

    if (timestampFraction >= maxFraction) {
      throw new Error("Invalid PCAP packet timestamp.");
    }

    const timestamp =
      timestampSeconds * 1000 +
      (nanoseconds ? timestampFraction / 1_000_000 : timestampFraction / 1000);

    offset += 16;

    if (capturedLength > data.length - offset) {
      throw new Error("The PCAP file has an incomplete packet.");
    }

    packets.push({
      data: data.subarray(offset, offset + capturedLength),
      timestamp,
    });

    offset += capturedLength;
  }

  return packets;
};

const parsePcapNgMetadata = (
  data: Buffer,
): { timestampSettings: PcapNgTimestampSettings[]; parserInput: Buffer } => {
  const settings: PcapNgTimestampSettings[] = [];
  const parserBlocks: Buffer[] = [];
  let littleEndian: boolean | undefined;
  let offset = 0;

  while (offset < data.length) {
    if (data.length - offset < 12) {
      throw new Error("The PCAPNG file has an incomplete block header.");
    }

    if (data.readUInt32BE(offset) === 0x0a0d0d0a) {
      if (data.length - offset < 28) {
        throw new Error("The PCAPNG file has an incomplete section header.");
      }

      const byteOrderMagic = data.readUInt32BE(offset + 8);

      if (byteOrderMagic === 0x1a2b3c4d) {
        littleEndian = false;
      } else if (byteOrderMagic === 0x4d3c2b1a) {
        littleEndian = true;
      } else {
        throw new Error("The PCAPNG file has an invalid byte-order marker.");
      }
    }

    if (littleEndian === undefined) {
      throw new Error("The PCAPNG file is missing a section header.");
    }

    const readUInt16 = littleEndian
      ? (position: number) => data.readUInt16LE(position)
      : (position: number) => data.readUInt16BE(position);
    const readUInt32 = littleEndian
      ? (position: number) => data.readUInt32LE(position)
      : (position: number) => data.readUInt32BE(position);
    const blockType = readUInt32(offset);
    const blockLength = readUInt32(offset + 4);

    if (
      blockLength < 12 ||
      blockLength % 4 !== 0 ||
      blockLength > data.length - offset
    ) {
      throw new Error("The PCAPNG file has an invalid or incomplete block.");
    }

    if (blockType === 1) {
      if (blockLength < 20) {
        throw new Error("The PCAPNG file has an incomplete interface block.");
      }

      let ticksPerSecond = 1_000_000;
      let offsetSeconds = 0n;
      let optionOffset = offset + 16;
      const optionsEnd = offset + blockLength - 4;
      let parserNameOption: Buffer | undefined;
      let removedTimestampOptions = false;

      while (optionOffset < optionsEnd) {
        if (optionsEnd - optionOffset < 4) {
          throw new Error("The PCAPNG interface options are malformed.");
        }

        const code = readUInt16(optionOffset);
        const optionLength = readUInt16(optionOffset + 2);
        const optionDataOffset = optionOffset + 4;
        const paddedLength = Math.ceil(optionLength / 4) * 4;

        if (paddedLength > optionsEnd - optionDataOffset) {
          throw new Error("The PCAPNG interface options are incomplete.");
        }

        if (code === 0) {
          if (optionLength !== 0) {
            throw new Error("The PCAPNG end-of-options marker is malformed.");
          }
          break;
        }

        if (code === 9) {
          removedTimestampOptions = true;
          if (optionLength !== 1) {
            throw new Error("The PCAPNG timestamp resolution is malformed.");
          }

          const resolution = data[optionDataOffset];
          const base = resolution & 0x80 ? 2 : 10;
          ticksPerSecond = base ** (resolution & 0x7f);

          if (!Number.isFinite(ticksPerSecond) || ticksPerSecond <= 0) {
            throw new Error("The PCAPNG timestamp resolution is unsupported.");
          }
        } else if (code === 14) {
          removedTimestampOptions = true;
          if (optionLength !== 8) {
            throw new Error("The PCAPNG timestamp offset is malformed.");
          }

          offsetSeconds = littleEndian
            ? data.readBigInt64LE(optionDataOffset)
            : data.readBigInt64BE(optionDataOffset);
        } else if (code === 2 && optionLength >= 2) {
          parserNameOption = data.subarray(
            optionOffset,
            optionDataOffset + paddedLength,
          );
        }

        optionOffset = optionDataOffset + paddedLength;
      }

      settings.push({ ticksPerSecond, offsetSeconds });

      // The parser misreads variable-length options.
      if (removedTimestampOptions) {
        const safeOption = parserNameOption ?? Buffer.alloc(8);
        if (!parserNameOption) {
          if (littleEndian) {
            safeOption.writeUInt16LE(0xffff, 0);
            safeOption.writeUInt16LE(2, 2);
          } else {
            safeOption.writeUInt16BE(0xffff, 0);
            safeOption.writeUInt16BE(2, 2);
          }
        }

        const block = Buffer.concat([
          data.subarray(offset, offset + 16),
          safeOption,
          data.subarray(offset + blockLength - 4, offset + blockLength),
        ]);
        if (littleEndian) {
          block.writeUInt32LE(block.length, 4);
          block.writeUInt32LE(block.length, block.length - 4);
        } else {
          block.writeUInt32BE(block.length, 4);
          block.writeUInt32BE(block.length, block.length - 4);
        }
        parserBlocks.push(block);
      } else {
        parserBlocks.push(data.subarray(offset, offset + blockLength));
      }
    } else {
      parserBlocks.push(data.subarray(offset, offset + blockLength));
    }

    offset += blockLength;
  }

  return {
    timestampSettings: settings,
    parserInput: Buffer.concat(parserBlocks),
  };
};

const getPcapNgTimestamp = (
  packet: {
    interfaceId: number;
    timestampHigh: number;
    timestampLow: number;
  },
  settings: PcapNgTimestampSettings[],
): number => {
  if (
    !Number.isInteger(packet.interfaceId) ||
    packet.interfaceId < 0 ||
    packet.interfaceId >= settings.length ||
    !Number.isInteger(packet.timestampHigh) ||
    packet.timestampHigh < 0 ||
    packet.timestampHigh > 0xffffffff ||
    !Number.isInteger(packet.timestampLow) ||
    packet.timestampLow < 0 ||
    packet.timestampLow > 0xffffffff
  ) {
    throw new Error("The PCAPNG packet has an invalid capture timestamp.");
  }

  const { ticksPerSecond, offsetSeconds } = settings[packet.interfaceId];
  const ticks =
    (BigInt(packet.timestampHigh) << 32n) | BigInt(packet.timestampLow);
  const timestamp =
    (Number(ticks) / ticksPerSecond + Number(offsetSeconds)) * 1000;

  if (!Number.isFinite(timestamp) || Math.abs(timestamp) > 8.64e15) {
    throw new Error(
      "The PCAPNG packet timestamp is outside the supported range.",
    );
  }

  return timestamp;
};

const parsePcapNg = async (data: Buffer): Promise<RawPacket[]> => {
  const parser = new PCAPNGParser();
  const { timestampSettings, parserInput } = parsePcapNgMetadata(data);
  const packets: RawPacket[] = [];

  return new Promise((resolve, reject) => {
    parser.on("data", (packet) => {
      try {
        packets.push({
          data: packet.data,
          timestamp: getPcapNgTimestamp(packet, timestampSettings),
        });
      } catch (error) {
        const parseError =
          error instanceof Error
            ? error
            : new Error("The PCAPNG packet timestamp is invalid.");
        reject(parseError);
        parser.destroy(parseError);
      }
    });

    parser.once("error", reject);

    parser.once("close", () => {
      resolve(packets);
    });

    Readable.from([parserInput]).pipe(parser);
  });
};

export const analyzeCapture = async (
  data: Buffer,
): Promise<AnalyzedPacket[]> => {
  if (data.length === 0) {
    throw new Error("The capture file is empty.");
  }

  const rawPackets = isPcapNg(data)
    ? await parsePcapNg(data)
    : parseClassicPcap(data);

  return rawPackets.flatMap((packet, index) => {
    const analyzed = analyzePacket(index + 1, packet.data, packet.timestamp);

    return analyzed ? [analyzed] : [];
  });
};
