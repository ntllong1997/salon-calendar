import { createContext, useContext } from 'react';

// { data, clock, board, act, refresh, say, open, close, goTo, canEdit, isOwner }
// plus everything from hooks/usePlacing.js
const SalonContext = createContext(null);

export const SalonProvider = SalonContext.Provider;
export const useSalonContext = () => useContext(SalonContext);
