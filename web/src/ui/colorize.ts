import type { OutputLine } from "../core/shell";
import { symbolTypeInfo } from "../explain/knowledge";

export interface Segment {
  text: string;
  className?: string;
}

const NM_LINE = /^([0-9a-f]{8}|[0-9a-f]{16}|\s{8}|\s{16}) (\S) (.*)$/;
const DUMP_LINE = /^ ([0-9a-f]{4,16}) ((?:[0-9a-f ]{8} ){4}) (.*)$/;

function nmSegments(text: string): Segment[] {
  const match = NM_LINE.exec(text);
  if (match === null) return /^.+:$/.test(text) ? [{ text, className: "t-heading" }] : [{ text }];
  const [, address, type, name] = match as unknown as [string, string, string, string];
  return [
    { text: address, className: "t-dim" },
    { text: " " },
    { text: type, className: `t-type t-type--${symbolTypeInfo(type).family}` },
    { text: " " },
    { text: name, className: "t-name" },
  ];
}

function objdumpSegments(text: string): Segment[] {
  const dump = DUMP_LINE.exec(text);
  if (dump !== null) {
    const [, address, hex, ascii] = dump as unknown as [string, string, string, string];
    return [
      { text: " " },
      { text: address, className: "t-dim" },
      { text: " " },
      { text: hex, className: "t-hex" },
      { text: " " },
      { text: ascii, className: "t-ascii" },
    ];
  }
  if (/^Contents of section .+:$/.test(text)) return [{ text, className: "t-section" }];
  if (/^(In archive .+:|.+:\s+file format \S+)$/.test(text)) return [{ text, className: "t-heading" }];
  if (/^(architecture: |start address )/.test(text)) return [{ text, className: "t-key" }];
  if (/^[A-Z_]+(, [A-Z_]+)*$/.test(text)) return [{ text, className: "t-flags" }];
  return [{ text }];
}

/** Splits one output line into styled pieces. Pure: unit tested. */
export function colorize(line: OutputLine): Segment[] {
  if (line.kind === "stderr" || line.kind === "error") return [{ text: line.text, className: "t-error" }];
  if (line.kind === "info") return [{ text: line.text, className: "t-info" }];
  if (line.kind === "muted") return [{ text: line.text, className: "t-dim" }];
  if (line.tool === "nm") return nmSegments(line.text);
  if (line.tool === "objdump") return objdumpSegments(line.text);
  return [{ text: line.text }];
}
