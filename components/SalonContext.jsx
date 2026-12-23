import { createContext, useContext } from 'react';

// { data, clock, plan, quote, act, refresh, say, open, close, canEdit, isOwner }
const SalonContext = createContext(null);

export const SalonProvider = SalonContext.Provider;
export const useSalonContext = () => useContext(SalonContext);
