import { createContext, useContext, useEffect, useState } from 'react';
import { getSettings, getContact, getFooterPages } from '../services/public';
import { DEFAULT_LISTS } from '../lib/constants';

const Ctx = createContext({ main: {}, contact: {}, footerPages: [], loading: true, list: () => [], siteName: 'منصة المسجد' });
export const useSettings = () => useContext(Ctx);

export function SettingsProvider({ children }) {
  const [state, setState] = useState({ main: {}, contact: {}, footerPages: [], loading: true });
  useEffect(() => {
    let off = false;
    Promise.all([getSettings(), getContact(), getFooterPages().catch(() => [])])
      .then(([main, contact, footerPages]) => !off && setState({ main, contact, footerPages, loading: false }))
      .catch(() => !off && setState((s) => ({ ...s, loading: false })));
    return () => { off = true; };
  }, []);
  const list = (name) => (state.main.lists?.[name]?.length ? state.main.lists[name] : DEFAULT_LISTS[name] || []);
  const siteName = state.main.mosqueName || 'منصة المسجد';
  return <Ctx.Provider value={{ ...state, list, siteName }}>{children}</Ctx.Provider>;
}
