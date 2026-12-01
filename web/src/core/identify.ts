/** What the "file" command reports, read directly from the bytes. */
export interface Identity {
  kind: "elf" | "archive" | "text" | "data" | "empty";
  summary: string;
  elf?: ElfSummary;
}

export interface ElfSummary {
  bits: 32 | 64;
  littleEndian: boolean;
  type: string;
  machine: string;
  entry: bigint;
  sectionCount: number;
  hasSymbolTable: boolean;
}

const MACHINES: Record<number, string> = {
  3: "Intel 80386",
  40: "ARM",
  62: "x86-64",
  183: "ARM aarch64",
  243: "RISC-V",
};

const TYPES: Record<number, string> = {
  1: "relocatable",
  2: "executable",
  3: "shared object",
  4: "core file",
};

function isText(bytes: Uint8Array): boolean {
  const sample = bytes.subarray(0, 4096);
  return sample.every((b) => b === 9 || b === 10 || b === 13 || (b >= 32 && b < 127) || b >= 160);
}

function countArchiveMembers(bytes: Uint8Array): number {
  const decoder = new TextDecoder("latin1");
  let cursor = 8;
  let members = 0;
  while (cursor + 60 <= bytes.length) {
    const name = decoder.decode(bytes.subarray(cursor, cursor + 16));
    const size = Number.parseInt(decoder.decode(bytes.subarray(cursor + 48, cursor + 58)), 10);
    if (!Number.isFinite(size) || size < 0) break;
    if (!name.startsWith("/ ") && !name.startsWith("// ") && !name.startsWith("/SYM64/")) members++;
    cursor += 60 + size + (size % 2);
  }
  return members;
}

function readElf(bytes: Uint8Array): ElfSummary | null {
  if (bytes.length < 52) return null;
  const bits = bytes[4] === 2 ? 64 : bytes[4] === 1 ? 32 : null;
  if (bits === null || (bits === 64 && bytes.length < 64)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const littleEndian = bytes[5] === 1;
  const is64 = bits === 64;
  const shoff = is64 ? view.getBigUint64(40, littleEndian) : BigInt(view.getUint32(32, littleEndian));
  const sectionCount = view.getUint16(is64 ? 60 : 48, littleEndian);
  const entrySize = is64 ? 64 : 40;
  let hasSymbolTable = false;
  for (let i = 0; i < sectionCount; i++) {
    const offset = Number(shoff) + i * entrySize;
    if (offset + entrySize > bytes.length) break;
    if (view.getUint32(offset + 4, littleEndian) === 2) hasSymbolTable = true;
  }
  return {
    bits,
    littleEndian,
    type: TYPES[view.getUint16(16, littleEndian)] ?? "unknown type",
    machine: MACHINES[view.getUint16(18, littleEndian)] ?? "unknown machine",
    entry: is64 ? view.getBigUint64(24, littleEndian) : BigInt(view.getUint32(24, littleEndian)),
    sectionCount,
    hasSymbolTable,
  };
}

export function identify(bytes: Uint8Array): Identity {
  if (bytes.length === 0) return { kind: "empty", summary: "empty" };
  if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
    const elf = readElf(bytes);
    if (elf === null) return { kind: "data", summary: "ELF, truncated header" };
    const symbols = elf.hasSymbolTable ? "with symbol table" : "stripped";
    const order = elf.littleEndian ? "LSB" : "MSB";
    return {
      kind: "elf",
      summary: `ELF ${elf.bits}-bit ${order} ${elf.type}, ${elf.machine}, ${symbols}`,
      elf,
    };
  }
  if (new TextDecoder("latin1").decode(bytes.subarray(0, 8)) === "!<arch>\n") {
    const members = countArchiveMembers(bytes);
    return { kind: "archive", summary: `current ar archive (static library), ${members} members` };
  }
  if (isText(bytes)) return { kind: "text", summary: "ASCII text" };
  return { kind: "data", summary: "data" };
}
