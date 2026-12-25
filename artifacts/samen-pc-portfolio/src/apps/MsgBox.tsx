import { useState } from 'react';
import { closeWindow } from '@/os/system';
import { Icon } from '@/ui/icons';
import type { AppProps } from '.';

// Not lazy like the other apps: a dialog has to be ready for the keyboard at once.
export function MsgBox({ id, args }: AppProps) {
  const [value, setValue] = useState<string>(args.input ?? '');
  const asking = args.input !== undefined;
  const press = (label: string) => { args.resolve(asking ? (label === 'OK' ? value : null) : label); closeWindow(id); };
  return <form className="msgbox" onSubmit={(event) => { event.preventDefault(); press(args.buttons[0]); }} onKeyDown={(event) => { if (event.key === 'Escape') closeWindow(id); }}>
    <div><Icon name={args.msgIcon} size={36} /><div><p>{args.text}</p>{asking && <input data-autofocus maxLength={args.maxLength} value={value} onChange={(event) => setValue(event.target.value)} onFocus={(event) => event.target.select()} aria-label={args.text} />}</div></div>
    <footer>{args.buttons.map((label: string, i: number) => <button key={label} type={i ? 'button' : 'submit'} className={`btn ${i ? '' : 'default'}`} data-autofocus={!asking && !i ? '' : undefined} onClick={i ? () => press(label) : undefined}>{label}</button>)}</footer>
  </form>;
}
