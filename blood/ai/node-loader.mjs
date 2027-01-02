import { readFile } from 'node:fs/promises'
export const bytes = await readFile(new URL('./stekky-ai.wasm', import.meta.url))
