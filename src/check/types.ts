import type { Page } from "../page.ts";

export interface Finding { rule: string; file: string; line: number; message: string }
export type Add = (rule: string, line: number, message: string, file?: string) => void;
export interface Options { budgetKb: number }
export type Check = (page: Page, add: Add, options: Options) => void;

export const short = (text: string, length = 60): string => (text.length > length ? `${text.slice(0, length - 1)}…` : text);
