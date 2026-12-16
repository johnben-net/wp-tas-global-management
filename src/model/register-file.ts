// The file with all data, which `tools/register-file.ts` writes and the dashboard reads.

export const REGISTER_FILE = 'register.json';

export interface RegisterFile {
  readonly files: Readonly<Record<string, string>>;
  /** Empty if the dashboard must use the date of the computer. */
  readonly date: string | null;
}
