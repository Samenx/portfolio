import { useEffect } from 'react';
import { api } from '@/os/api';
import { loadContent } from '@/os/content';
import { settings } from '@/os/settings';
import { setPhase, system } from '@/os/system';
import { Desktop } from '@/shell/Desktop';
import { Professional } from '@/shell/Professional';
import { Bios, Boot, Bsod, Login, Message, Off } from '@/shell/Startup';
import { IconSprite } from '@/ui/icons';

export function App() {
  const phase = system.use((state) => state.phase);
  const theme = settings.use((state) => state.theme);

  useEffect(() => {
    void loadContent();
    // Shared links go straight in: #professional, or #open=seer
    if (location.hash === '#professional') setPhase('professional');
    else if (location.hash.startsWith('#open=')) setPhase('desktop');
    if (!sessionStorage.getItem('counted')) { sessionStorage.setItem('counted', '1'); void api('/visits', { method: 'POST' }).catch(() => {}); }
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { document.documentElement.dataset.phase = phase; }, [phase]);

  return <>
    <IconSprite />
    {phase === 'bios' && <Bios />}
    {phase === 'boot' && <Boot />}
    {phase === 'login' && <Login />}
    {(phase === 'welcome' || phase === 'logoff' || phase === 'shutdown') && <Message key={phase} phase={phase} />}
    {phase === 'desktop' && <Desktop />}
    {phase === 'off' && <Off />}
    {phase === 'bsod' && <Bsod />}
    {phase === 'professional' && <Professional />}
  </>;
}
