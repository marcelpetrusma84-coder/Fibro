// leeg.tsx - onderdelen van IsoCity die Stekky niet gebruikt: samen bouwen via de server van de maker, cheats, het
// taalmenu en de testschermen. Zo komt die code (en Supabase) niet in het bestand.
export const useMultiplayerOptional = () => null
export const useMultiplayer = () => { throw new Error('samen bouwen zit er nog niet in') }
export const useCheatCodes = () => ({ triggeredCheat: null as any, showVinnieDialog: false, setShowVinnieDialog: (_: boolean) => {}, clearTriggeredCheat: () => {} })
export const VinnieDialog = (_: any) => null
export const ShareModal = (_: any) => null
export const LanguageSelector = (_: any) => null
export const SpriteTestPanel = (_: any) => null
export const useSearchParams = () => null
export const useRouter = () => ({ replace: (..._: any[]) => {} })
export default function Image(_: any) { return null }
export const useMultiplayerSync = () => ({ isMultiplayer: false, isHost: false, playerCount: 0, roomCode: null as string | null, players: [] as any[], broadcastPlace: (_: any) => {}, leaveRoom: () => {} })
