/** Turns the text printed by my_nm and my_objdump back into data. */

export interface NmSymbol {
  address: string | null;
  type: string;
  name: string;
}

export interface NmFile {
  name: string | null;
  symbols: NmSymbol[];
}

const NM_LINE = /^([0-9a-f]{8}|[0-9a-f]{16}|\s{8}|\s{16}) (\S) (.*)$/;
const FILE_HEADER = /^(.+):$/;

export function parseNm(stdout: string): NmFile[] {
  const files: NmFile[] = [];
  let current: NmFile | null = null;
  for (const line of stdout.split("\n")) {
    if (line === "") continue;
    const symbol = NM_LINE.exec(line);
    if (symbol !== null) {
      if (current === null) {
        current = { name: null, symbols: [] };
        files.push(current);
      }
      const address = (symbol[1] as string).trim();
      current.symbols.push({ address: address === "" ? null : address, type: symbol[2] as string, name: symbol[3] as string });
      continue;
    }
    const header = FILE_HEADER.exec(line);
    if (header !== null) {
      current = { name: header[1] as string, symbols: [] };
      files.push(current);
    }
  }
  return files;
}

export interface ObjdumpSection {
  name: string;
  start: string;
  bytes: number;
}

export interface ObjdumpFile {
  name: string;
  format: string;
  archive: string | null;
  architecture: string | null;
  flagsValue: string | null;
  flags: string[];
  startAddress: string | null;
  sections: ObjdumpSection[];
}

const DUMP_LINE = /^ ([0-9a-f]{4,16}) ((?:[0-9a-f ]{8} ){4}) /;

function countBytes(hex: string): number {
  return hex.replace(/\s/g, "").length / 2;
}

export function parseObjdump(stdout: string): ObjdumpFile[] {
  const files: ObjdumpFile[] = [];
  let archive: string | null = null;
  let file: ObjdumpFile | null = null;
  let expectFlags = false;
  for (const line of stdout.split("\n")) {
    const archiveMatch = /^In archive (.+):$/.exec(line);
    const formatMatch = /^(.+):\s+file format (\S+)$/.exec(line);
    const archMatch = /^architecture: (.+), flags 0x([0-9a-f]+):$/.exec(line);
    const startMatch = /^start address 0x([0-9a-f]+)$/.exec(line);
    const sectionMatch = /^Contents of section (.+):$/.exec(line);
    const dumpMatch = DUMP_LINE.exec(line);
    if (archiveMatch !== null) {
      archive = archiveMatch[1] as string;
    } else if (formatMatch !== null) {
      file = { name: formatMatch[1] as string, format: formatMatch[2] as string, archive, architecture: null, flagsValue: null, flags: [], startAddress: null, sections: [] };
      files.push(file);
    } else if (file !== null && archMatch !== null) {
      file.architecture = archMatch[1] as string;
      file.flagsValue = archMatch[2] as string;
      expectFlags = true;
      continue;
    } else if (file !== null && expectFlags) {
      file.flags = line.split(", ").filter((flag) => flag.length > 0);
    } else if (file !== null && startMatch !== null) {
      file.startAddress = startMatch[1] as string;
    } else if (file !== null && sectionMatch !== null) {
      file.sections.push({ name: sectionMatch[1] as string, start: "", bytes: 0 });
    } else if (file !== null && dumpMatch !== null) {
      const section = file.sections.at(-1);
      if (section !== undefined) {
        if (section.start === "") section.start = dumpMatch[1] as string;
        section.bytes += countBytes(dumpMatch[2] as string);
      }
    }
    expectFlags = false;
  }
  return files;
}
