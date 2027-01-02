// Rollback per game: change true to false. No saved game or network format changes.
const enabled = globalThis.process?.env?.STEKKY_AI !== 'javascript'
export const BLOOD_AI = Object.freeze({ duelyst: enabled, tanks: enabled, schaken: enabled, dammen: enabled })
