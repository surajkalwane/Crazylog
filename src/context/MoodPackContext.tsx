import { createContext, useContext } from 'react';
import { DEFAULT_MOOD_PACK, MOOD_PACK_MAP } from '../constants/journalData';
import type { MoodPackId, MoodPackMeta } from '../types/journal';

interface MoodPackContextValue {
  packId: MoodPackId;
  packMeta: MoodPackMeta;
}

const MoodPackContext = createContext<MoodPackContextValue>({
  packId: DEFAULT_MOOD_PACK,
  packMeta: MOOD_PACK_MAP[DEFAULT_MOOD_PACK],
});

interface MoodPackProviderProps {
  packId: MoodPackId;
  children: React.ReactNode;
}

export function MoodPackProvider({ packId, children }: MoodPackProviderProps) {
  const packMeta = MOOD_PACK_MAP[packId] ?? MOOD_PACK_MAP[DEFAULT_MOOD_PACK];
  return (
    <MoodPackContext.Provider value={{ packId: packMeta.id, packMeta }}>
      {children}
    </MoodPackContext.Provider>
  );
}

export function useMoodPack(): MoodPackContextValue {
  return useContext(MoodPackContext);
}
