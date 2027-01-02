import { readFile } from 'node:fs/promises'
export const bytes = await readFile(new URL('./policy.wasm', import.meta.url))
