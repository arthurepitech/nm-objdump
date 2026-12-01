export type FileOrigin = "sample" | "upload";

export interface VirtualFile {
  readonly name: string;
  readonly bytes: Uint8Array;
  readonly origin: FileOrigin;
  readonly description?: string;
}

export const MAX_UPLOAD_BYTES = 32 * 1024 * 1024;

/**
 * File names come from the user's disk: keep the base name only, and make
 * sure it can never be read as an option or escape the working directory.
 */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[^\w.+@=,-]/g, "_").replace(/^[-.]+/, "");
  return cleaned.length > 0 ? cleaned.slice(0, 96) : "upload.bin";
}

/** The files the tools can see: samples first, then the user's uploads. */
export class VirtualFiles {
  private readonly files = new Map<string, VirtualFile>();

  add(file: VirtualFile): VirtualFile {
    this.files.set(file.name, file);
    return file;
  }

  get(name: string): VirtualFile | undefined {
    return this.files.get(name);
  }

  list(): VirtualFile[] {
    return [...this.files.values()];
  }

  names(): string[] {
    return [...this.files.keys()];
  }

  /** A free name for an upload: "a.out", "a.out.1", "a.out.2"... */
  freeName(wanted: string): string {
    let candidate = wanted;
    for (let i = 1; this.files.has(candidate); i++) candidate = `${wanted}.${i}`;
    return candidate;
  }
}
