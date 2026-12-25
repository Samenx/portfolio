// Every icon on the machine, drawn for this site and shipped with it. Nothing
// is loaded from somebody else's server, so nothing can go missing.
import { memo, useState, type CSSProperties } from 'react';

const lin = (id: string, stops: string, angle: 'v' | 'd' = 'd') => {
  const parts = stops.split(' ');
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${angle === 'd' ? 0.8 : 0}" y2="1">${parts.map((color, i) => `<stop offset="${i / (parts.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
};

const DEFS = [
  lin('g-folder', '#fffbd1 #ffe27a #eeb22c'), lin('g-folderback', '#ffe794 #d79a1b'),
  lin('g-blue', '#a9d3ff #3b86ee #1246ad'), lin('g-screen', '#9ad4ff #2f7be6 #0b3a9c'),
  lin('g-green', '#c3f59a #4fb72d #1f7212'), lin('g-red', '#ffb19c #e8432a #a31508'),
  lin('g-silver', '#ffffff #dbe2ec #97a4b9'), lin('g-steel', '#e9eef6 #9fb0ca #5a6c8c'),
  lin('g-paper', '#ffffff #f4f8ff #cfddf4'), lin('g-gold', '#fff6b8 #f7c52f #b97a05'),
  lin('g-orange', '#ffe1a3 #f79224 #b9500a'), lin('g-purple', '#dcc7ff #8a5ad6 #4a2496'),
  lin('g-dark', '#6b7688 #2a3140 #0c0f16'), lin('g-skin', '#ffe6cc #eeb184'), lin('g-brown', '#d9a066 #8a5a2b #5a3614'),
  lin('g-teal', '#b4f3f0 #27a7a5 #0c5d66'),
].join('');

const paper = (inner = '') => `<path d="M10 3h20l9 9v33H10z" fill="url(#g-paper)" stroke="#6f86ad" stroke-width="1.3"/><path d="M30 3v9h9z" fill="#b7c9e8" stroke="#6f86ad" stroke-width="1.3" stroke-linejoin="round"/>${inner}`;
const lines = (x: number, y: number, widths: number[], color = '#7d95bf') => widths.map((w, i) => `<path d="M${x} ${y + i * 4.5}h${w}" stroke="${color}" stroke-width="1.7"/>`).join('');
const folder = (inner = '') => `<path d="M3 12q0-3 3-3h11l4 4h19q3 0 3 3v22q0 3-3 3H6q-3 0-3-3z" fill="url(#g-folderback)" stroke="#a8730f" stroke-width="1.2"/>${inner}<path d="M3 20q0-2 2-2h38q2.4 0 2 2l-2 18q-.4 3-3 3H6q-3 0-3-3z" fill="url(#g-folder)" stroke="#b27c13" stroke-width="1.2"/><path d="M5 20h38" stroke="#fffef0" stroke-width="1.4"/>`;
const monitor = (inner: string, y = 0) => `<g transform="translate(0 ${y})"><path d="M14 38h20l3 5H11z" fill="url(#g-silver)" stroke="#77859d"/><path d="M20 33h8v6h-8z" fill="#aab5c8"/><rect x="4" y="4" width="40" height="30" rx="3" fill="url(#g-silver)" stroke="#6e7d97" stroke-width="1.3"/><rect x="8" y="8" width="32" height="22" rx="1" fill="url(#g-screen)" stroke="#23407e"/>${inner}</g>`;
const disc = (fill: string, stroke: string, inner: string) => `<circle cx="24" cy="24" r="20" fill="url(#${fill})" stroke="${stroke}" stroke-width="1.5"/><path d="M9 17a17 17 0 0 1 30 0q-15 7-30 0z" fill="#fff" opacity=".38"/>${inner}`;
const music = '<path d="M31 14v17.5a5 4 0 1 1-2.6-3.4V19l-11 2.6v13a5 4 0 1 1-2.6-3.4V17.5z" fill="url(#g-blue)" stroke="#153a86"/>';
const gear = (cx: number, cy: number, r: number, fill: string) => `<g transform="translate(${cx} ${cy})">${[0, 45, 90, 135].map((a) => `<rect x="${-r * 0.24}" y="${-r}" width="${r * 0.48}" height="${r * 2}" rx="1.3" transform="rotate(${a})" fill="url(#${fill})" stroke="#4d5b75" stroke-width=".8"/>`).join('')}<circle r="${r * 0.72}" fill="url(#${fill})" stroke="#4d5b75" stroke-width=".8"/><circle r="${r * 0.3}" fill="#fff" stroke="#4d5b75" stroke-width=".8"/></g>`;
const globe = '<circle cx="24" cy="24" r="19" fill="url(#g-screen)" stroke="#123b8c" stroke-width="1.3"/><path d="M13 11q8-4 12 0-1 5-6 5-1 5-6 4-4 6 2 8 5 2 3 7-3 4-6-1-6-6-6-11 1-8 7-12zM29 20q7-5 12-1 2 6-1 11-4 6-8 5-1-6-4-9-1-4 1-6z" fill="url(#g-green)" stroke="#2f7a1b" stroke-width=".7"/><path d="M11 14a16 16 0 0 1 22-6q-9 8-22 6z" fill="#fff" opacity=".4"/>';

const SYMBOLS: Record<string, string> = {
  // Places
  folder: folder(),
  folderopen: `<path d="M3 12q0-3 3-3h11l4 4h17q3 0 3 3v22H6q-3 0-3-3z" fill="url(#g-folderback)" stroke="#a8730f" stroke-width="1.2"/><path d="M10 21q.6-2 2.6-2H45q2 0 1.3 2L40 39q-.8 2-3 2H5z" fill="url(#g-folder)" stroke="#b27c13" stroke-width="1.2"/>`,
  documents: folder('<path d="M14 5h17l5 5v20H14z" fill="url(#g-paper)" stroke="#6f86ad"/><path d="M18 11h11M18 15h14" stroke="#7d95bf" stroke-width="1.6"/>'),
  pictures: folder('<rect x="11" y="5" width="26" height="22" fill="#fff" stroke="#6f86ad"/><rect x="13" y="7" width="22" height="18" fill="url(#g-screen)"/><circle cx="30" cy="11" r="2" fill="#ffe27a"/>'),
  music: folder('<rect x="12" y="4" width="24" height="22" fill="url(#g-paper)" stroke="#6f86ad"/><path d="M28 7v10a3 2.4 0 1 1-1.6-2V10l-5 1v8a3 2.4 0 1 1-1.6-2V9z" fill="#2c65c9"/>'),
  projects: folder('<rect x="10" y="5" width="28" height="22" rx="1" fill="#0d1422" stroke="#4e6188"/><path d="M14 10l4 3-4 3M20 17h7" stroke="#6bff8f" stroke-width="1.8" fill="none"/>'),
  computer: monitor('<path d="M8 25q10-7 18-3t14-2v10H8z" fill="url(#g-green)"/>'),
  drive: '<path d="M8 14h32l5 16H3z" fill="url(#g-silver)" stroke="#6e7d97" stroke-width="1.2"/><path d="M3 30h42v8q0 2-2 2H5q-2 0-2-2z" fill="url(#g-steel)" stroke="#6e7d97" stroke-width="1.2"/><path d="M8 35h18" stroke="#4d5b75" stroke-width="2"/><circle cx="39" cy="35" r="2" fill="#5fe03a" stroke="#2f7a1b" stroke-width=".7"/>',
  cd: '<circle cx="24" cy="24" r="20" fill="url(#g-silver)" stroke="#6e7d97" stroke-width="1.2"/><path d="M24 24L9 11a20 20 0 0 1 9-6z" fill="#b38cff" opacity=".6"/><path d="M24 24L39 37a20 20 0 0 1-9 6z" fill="#7be3ff" opacity=".7"/><path d="M24 24L5 20a20 20 0 0 1 4-9z" fill="#9dffb0" opacity=".55"/><path d="M24 24l19 4a20 20 0 0 1-4 9z" fill="#ffd2f1" opacity=".7"/><circle cx="24" cy="24" r="6" fill="#eef3fb" stroke="#8a99b5"/><circle cx="24" cy="24" r="2.6" fill="#fff" stroke="#8a99b5"/>',
  floppy: '<path d="M5 5h34l4 4v34H5z" fill="url(#g-dark)" stroke="#10141d" stroke-width="1.2"/><rect x="13" y="5" width="20" height="13" fill="url(#g-silver)" stroke="#6e7d97"/><rect x="25" y="7" width="5" height="9" fill="#39445a"/><rect x="10" y="24" width="28" height="19" fill="url(#g-paper)"/><path d="M13 29h22M13 34h22M13 39h14" stroke="#5a8be0" stroke-width="1.5"/>',
  network: `<g transform="translate(12 0) scale(.72)">${monitor('')}</g><g transform="translate(0 13) scale(.72)">${monitor('')}</g>`,
  recycle: '<path d="M10 14h28l-4 30q-10 3-20 0z" fill="url(#g-silver)" stroke="#8291ab" stroke-width="1.2" opacity=".92"/><ellipse cx="24" cy="14" rx="14" ry="4.5" fill="#eef4fc" stroke="#8291ab" stroke-width="1.2"/><ellipse cx="24" cy="14.4" rx="11" ry="2.8" fill="#aebbd0"/><g fill="url(#g-green)" stroke="#256e14" stroke-width=".7" stroke-linejoin="round"><path d="M20 27l3.6-6h4l3 5 2-1-2 6-6-1 2-1.300-2-3-2 3.300z"/><path d="M18 28l3 5-1.700 1 1.700 3h3v4h-5l-3-5 1.500-3-1.800-1.200z"/><path d="M33 31l2 4-3 5h-3v2.200l-4-4 4-4V37h2l1-2.500-2-2.500z"/></g>',
  recyclefull: '<path d="M14 14l-3-7 8 2 4-6 6 6 7-3-1 8z" fill="url(#g-paper)" stroke="#8291ab"/><path d="M17 12l4-5 5 6 4-5 3 6" fill="#ffe9a8" stroke="#b48a28" stroke-width=".8"/><path d="M10 14h28l-4 30q-10 3-20 0z" fill="url(#g-silver)" stroke="#8291ab" stroke-width="1.2" opacity=".94"/><path d="M10 14q14 6 28 0" fill="none" stroke="#8291ab"/><g fill="url(#g-green)" stroke="#256e14" stroke-width=".7"><path d="M20 27l3.600-6h4l3 5 2-1-2 6-6-1 2-1.300-2-3-2 3.300z"/><path d="M18 28l3 5-1.700 1 1.700 3h3v4h-5l-3-5 1.500-3-1.800-1.200z"/><path d="M33 31l2 4-3 5h-3v2.200l-4-4 4-4V37h2l1-2.500-2-2.500z"/></g>',
  // Programs
  about: '<path d="M7 45q0-15 17-15t17 15z" fill="url(#g-blue)" stroke="#123b8c" stroke-width="1.2"/><path d="M19 30l5 6 5-6-2-3h-6z" fill="#fff"/><circle cx="24" cy="17" r="10.500" fill="url(#g-skin)" stroke="#a5713f"/><path d="M13 16Q12 4 24 4t11.500 11q-3-4-6-5-8 4-16.500 6z" fill="#3a2615"/>',
  browser: '<path d="M25 7a17 17 0 1 0 15.500 24h-9.200a8.500 8.500 0 0 1-15-4.500h26A17 17 0 0 0 25 7zm-8.500 14a8.500 8.500 0 0 1 16.500 0z" fill="url(#g-blue)" stroke="#123b8c" stroke-width="1.200" fill-rule="evenodd"/><path d="M4 40Q-3 28 18 12T45 6q3 3-2 10 0-5-5-5-10 0-22 11T7 38z" fill="url(#g-gold)" stroke="#b97a05" stroke-width=".8"/>',
  mail: '<path d="M4 13h34v24H4z" fill="url(#g-paper)" stroke="#5f79a8" stroke-width="1.200"/><path d="M4 13l17 14 17-14M4 37l12-13M38 37L26 24" fill="none" stroke="#5f79a8" stroke-width="1.200"/><path d="M45 30a10 10 0 0 1-17 7l-4 3V28h12l-4 4a5 5 0 0 0 8-2z" fill="url(#g-blue)" stroke="#123b8c"/>',
  guestbook: '<path d="M6 8q9-4 18 1 9-5 18-1v31q-9-4-18 1-9-5-18-1z" fill="url(#g-paper)" stroke="#7a5a2a" stroke-width="1.300"/><path d="M4 11v31q10-3 20 1 10-4 20-1V11" fill="none" stroke="url(#g-red)" stroke-width="3"/><path d="M24 9v31" stroke="#b9c7de"/><path d="M10 16q5-1.500 10 .5M10 21q5-1.500 10 .5M10 26q5-1.500 10 .5M28 16q5-2 9-.5" stroke="#7d95bf" stroke-width="1.500" fill="none"/><path d="M45 14L32 31l-3 5 5-3 13-17z" fill="url(#g-orange)" stroke="#8a4a08"/>',
  terminal: '<rect x="3" y="7" width="42" height="34" rx="2" fill="url(#g-silver)" stroke="#5b6a85" stroke-width="1.200"/><rect x="3" y="7" width="42" height="7" rx="2" fill="url(#g-blue)"/><rect x="6" y="15" width="36" height="23" fill="#050505"/><path d="M10 20l5 4-5 4" fill="none" stroke="#f2f2f2" stroke-width="2.200"/><path d="M18 30h9" stroke="#f2f2f2" stroke-width="2.200"/>',
  skills: `${monitor('', -2)}<g transform="translate(20 20)"><path d="M3 9l11-6 11 6v12l-11 6L3 21z" fill="url(#g-orange)" stroke="#8a4a08"/><path d="M3 9l11 6 11-6M14 15v12" fill="none" stroke="#8a4a08"/><path d="M8 6l11 6" stroke="#fff3cf" stroke-width="2"/></g>`,
  control: `<rect x="4" y="8" width="40" height="32" rx="3" fill="url(#g-silver)" stroke="#6e7d97" stroke-width="1.200"/><rect x="8" y="12" width="32" height="24" fill="url(#g-paper)" stroke="#9fb0ca"/>${gear(18, 24, 9, 'g-blue')}${gear(32, 28, 6, 'g-gold')}`,
  work: '<path d="M17 14V9q0-3 3-3h8q3 0 3 3v5" fill="none" stroke="#4a2a0c" stroke-width="3"/><rect x="4" y="13" width="40" height="28" rx="3" fill="url(#g-brown)" stroke="#4a2a0c" stroke-width="1.200"/><path d="M5 25q19 7 38 0" fill="none" stroke="#4a2a0c" stroke-width="1.500"/><path d="M7 16h34" stroke="#fff" stroke-opacity=".4" stroke-width="1.500"/><rect x="20" y="24" width="8" height="8" rx="1" fill="url(#g-gold)" stroke="#8f5c04"/>',
  achievements: '<path d="M12 6h24q0 20-9 24v5h7v7H14v-7h7v-5Q12 26 12 6z" fill="url(#g-gold)" stroke="#8f5c04" stroke-width="1.200"/><path d="M12 9H4q0 12 11 13M36 9h8q0 12-11 13" fill="none" stroke="#c98d12" stroke-width="3"/><path d="M17 9q0 12 4 17" stroke="#fffbe0" stroke-width="2.500" fill="none"/><rect x="14" y="38" width="20" height="6" fill="url(#g-brown)"/>',
  admin: '<path d="M24 3l17 5q1 26-17 37Q6 34 7 8z" fill="url(#g-blue)" stroke="#123b8c" stroke-width="1.300"/><path d="M24 3l17 5q1 26-17 37z" fill="url(#g-gold)" opacity=".95"/><path d="M24 24H7.500M24 24h16" stroke="#fff" stroke-width="1" opacity=".5"/><circle cx="24" cy="19" r="5" fill="#fff" stroke="#39506f"/><path d="M22 23h4l1.500 10h-7z" fill="#fff" stroke="#39506f"/>',
  notepad: `${paper(lines(15, 18, [19, 16, 19, 12, 17]))}<path d="M10 3h20v5H10z" fill="url(#g-blue)"/>`,
  paint: '<path d="M24 6C10 6 3 16 4 26s10 16 18 15c6-1 3-6 6-8s16 3 16-10S36 6 24 6z" fill="url(#g-brown)" stroke="#5a3614" stroke-width="1.200"/><circle cx="14" cy="17" r="4" fill="url(#g-red)"/><circle cx="25" cy="13" r="4" fill="url(#g-gold)"/><circle cx="35" cy="18" r="4" fill="url(#g-green)"/><circle cx="12" cy="28" r="4" fill="url(#g-blue)"/><path d="M46 4L27 26l-5 9 9-5L48 8z" fill="url(#g-orange)" stroke="#5a3614"/>',
  mines: `<rect x="4" y="4" width="40" height="40" fill="#c0c0c0"/><path d="M4 44V4h40" fill="none" stroke="#fff" stroke-width="3"/><path d="M44 4v40H4" fill="none" stroke="#808080" stroke-width="3"/><g stroke="#000" stroke-width="2.600"><path d="M24 10v28M10 24h28M14 14l20 20M34 14L14 34"/></g><circle cx="24" cy="24" r="9.500" fill="#000"/><circle cx="21" cy="21" r="2.600" fill="#fff"/>`,
  snake: '<rect x="4" y="4" width="40" height="40" rx="4" fill="#9bbc0f" stroke="#306230" stroke-width="2"/><path d="M11 36h18v-9H15v-9h14" fill="none" stroke="#0f380f" stroke-width="5.500"/><rect x="28" y="13.500" width="8" height="8" fill="#0f380f"/><rect x="33" y="15" width="2" height="2" fill="#9bbc0f"/><rect x="35" y="30" width="5" height="5" fill="#0f380f"/>',
  media: disc('g-blue', '#123b8c', '<circle cx="24" cy="24" r="12" fill="url(#g-orange)" stroke="#fff" stroke-width="2"/><path d="M20 17.500l11 6.500-11 6.500z" fill="#fff"/>'),
  calc: '<rect x="8" y="3" width="32" height="42" rx="3" fill="url(#g-steel)" stroke="#4d5b75" stroke-width="1.200"/><rect x="12" y="8" width="24" height="9" fill="#d5f0c4" stroke="#4d5b75"/>' + [0, 1, 2, 3].flatMap((c) => [0, 1, 2, 3].map((r) => `<rect x="${12 + c * 6.300}" y="${21 + r * 5.500}" width="5" height="4" rx="1" fill="${c === 3 ? '#e8432a' : '#fff'}"/>`)).join(''),
  taskmgr: '<rect x="4" y="6" width="40" height="34" rx="3" fill="url(#g-silver)" stroke="#6e7d97" stroke-width="1.200"/><rect x="8" y="10" width="32" height="26" fill="#041c04"/><path d="M8 18.500h32M8 27h32M18.500 10v26M29 10v26" stroke="#0f6b12"/><path d="M8 30l6-4 4 4 5-14 5 10 4-3 4 6 4-10" fill="none" stroke="#4dff4d" stroke-width="2"/>',
  display: monitor('<rect x="12" y="11" width="11" height="8" fill="url(#g-orange)"/><rect x="25" y="11" width="11" height="8" fill="url(#g-green)"/><rect x="12" y="20.500" width="24" height="7" fill="url(#g-purple)"/>'),
  sound: '<path d="M6 18h9l12-10v32L15 30H6z" fill="url(#g-silver)" stroke="#5b6a85" stroke-width="1.300"/><path d="M32 17q4 7 0 14M37 12q7 12 0 24" fill="none" stroke="url(#g-blue)" stroke-width="3" stroke-linecap="round"/>',
  mute: '<path d="M6 18h9l12-10v32L15 30H6z" fill="url(#g-silver)" stroke="#5b6a85" stroke-width="1.300"/><path d="M32 18l12 12M44 18L32 30" stroke="#d6301a" stroke-width="4"/>',
  run: '<rect x="3" y="9" width="42" height="30" rx="3" fill="url(#g-silver)" stroke="#6e7d97" stroke-width="1.200"/><rect x="3" y="9" width="42" height="8" rx="3" fill="url(#g-blue)"/><rect x="8" y="22" width="25" height="7" fill="#fff" stroke="#7f9db9"/><path d="M10 25.500h8" stroke="#222" stroke-width="2"/><path d="M29 28l14 7-6 2-2 6z" fill="#fff" stroke="#222"/>',
  search: '<path d="M27 28l15 14" stroke="url(#g-brown)" stroke-width="7" stroke-linecap="round"/><circle cx="19" cy="19" r="14" fill="#cfe8ff" opacity=".85" stroke="url(#g-steel)" stroke-width="4"/><path d="M10 17q3-8 11-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  help: disc('g-blue', '#123b8c', '<path d="M17.500 18q0-7 7-7t7 6.500q0 4-4 6-2 1-2 4" fill="none" stroke="#fff" stroke-width="4.500"/><circle cx="25.300" cy="33.500" r="2.800" fill="#fff"/>'),
  professional: '<path d="M8 3h24l8 8v34H8z" fill="#fff" stroke="#5b6a85" stroke-width="1.200"/><path d="M32 3v8h8z" fill="#dbe4f3" stroke="#5b6a85"/><rect x="12" y="8" width="13" height="15" fill="url(#g-blue)"/><circle cx="18.500" cy="13.500" r="3" fill="#ffe0bd"/><path d="M13 23q0-6 5.500-6t5.500 6z" fill="#fff"/><path d="M28 16h8M28 21h8M12 28h24M12 33h24M12 38h16" stroke="#7f93b5" stroke-width="2"/>',
  tour: disc('g-green', '#1f6b10', '<path d="M18 14l16 10-16 10z" fill="#fff"/>'),
  secret: '<rect x="11" y="4" width="26" height="41" fill="url(#g-brown)" stroke="#3a210a" stroke-width="1.300"/><rect x="15" y="8" width="18" height="14" fill="none" stroke="#3a210a"/><rect x="15" y="26" width="18" height="15" fill="none" stroke="#3a210a"/><circle cx="32" cy="25" r="2" fill="#f7c52f"/>',
  // Projects
  seer: '<path d="M2 31q6-5 11 0t11 0 11 0 11 0v13H2z" fill="url(#g-blue)" stroke="#123b8c"/><path d="M8 18q12-14 25 0l8-7q-2 7 0 14l-8-6Q20 32 8 18z" fill="url(#g-orange)" stroke="#8a4a08" stroke-width="1.200"/><circle cx="15" cy="17" r="2" fill="#222"/><path d="M21 13q4 5 0 10" stroke="#8a4a08" fill="none"/>',
  gharsa: '<path d="M14 30h20l-3 14H17z" fill="url(#g-orange)" stroke="#8a4a08" stroke-width="1.200"/><rect x="12" y="27" width="24" height="5" rx="1" fill="url(#g-orange)" stroke="#8a4a08"/><path d="M24 28V14" stroke="#1f7212" stroke-width="2.500"/><path d="M24 20Q8 21 7 6q16-1 17 14zM24 16q0-13 17-13 0 15-17 13z" fill="url(#g-green)" stroke="#1f6b10"/>',
  os: `<g stroke="#8f5c04" stroke-width="2.500">${[13, 20, 27, 34].map((p) => `<path d="M${p} 3v42M3 ${p}h42"/>`).join('')}</g><rect x="8" y="8" width="32" height="32" rx="2" fill="url(#g-dark)" stroke="#000"/><rect x="14" y="14" width="20" height="20" fill="url(#g-steel)" stroke="#111"/><path d="M19 29l5-11 5 11M21 25.500h6" stroke="#0c0f16" stroke-width="2" fill="none"/>`,
  lfs: '<ellipse cx="24" cy="26" rx="14" ry="19" fill="url(#g-dark)" stroke="#000"/><ellipse cx="24" cy="31" rx="9.500" ry="13" fill="#fff"/><ellipse cx="20" cy="14" rx="3" ry="4" fill="#fff"/><ellipse cx="28" cy="14" rx="3" ry="4" fill="#fff"/><circle cx="21" cy="15" r="1.500"/><circle cx="27" cy="15" r="1.500"/><path d="M18.500 19q5.500-4 11 0-5.500 6-11 0z" fill="url(#g-gold)" stroke="#8f5c04" stroke-width=".7"/><path d="M8 44q0-6 7-6 6 3 5 7zM40 44q0-6-7-6-6 3-5 7z" fill="url(#g-gold)" stroke="#8f5c04"/>',
  mentora: '<path d="M11 21v13q13 8 26 0V21z" fill="url(#g-purple)" stroke="#33156e"/><path d="M24 7L2 18l22 11 22-11z" fill="url(#g-purple)" stroke="#33156e" stroke-width="1.200"/><path d="M24 18l18 4v13" fill="none" stroke="#c98d12" stroke-width="2"/><path d="M40 34h4l1 9h-6z" fill="url(#g-gold)" stroke="#8f5c04"/>',
  // Files and links
  file: paper(), text: paper(lines(15, 18, [19, 19, 14, 19, 10])),
  pdf: paper('<rect x="5" y="22" width="26" height="13" rx="1" fill="url(#g-red)" stroke="#7c0f04"/><text x="18" y="32" font-family="Arial" font-weight="bold" font-size="9.500" fill="#fff" text-anchor="middle">PDF</text>'),
  image: paper('<rect x="14" y="17" width="21" height="17" fill="url(#g-screen)" stroke="#23407e"/><path d="M14 34l7-9 5 5 3-3 6 7z" fill="url(#g-green)"/><circle cx="30" cy="21" r="2" fill="#ffe27a"/>'),
  audio: paper(`<g transform="translate(4 7) scale(.85)">${music}</g>`),
  exe: '<rect x="5" y="7" width="38" height="34" rx="2" fill="url(#g-silver)" stroke="#5b6a85" stroke-width="1.200"/><rect x="5" y="7" width="38" height="8" rx="2" fill="url(#g-blue)"/><rect x="9" y="19" width="30" height="18" fill="#fff" stroke="#9fb0ca"/>',
  dll: paper(gear(20, 27, 7.500, 'g-steel') + gear(30, 35, 5, 'g-silver')),
  web: globe, github: disc('g-dark', '#000', '<path d="M15 13l4 3q5-1.500 10 0l4-3q2 4 .8 7 2 3 1 7-1.500 5-6.500 6 1.700 2 1.700 8h-10v-4q-5 1-7-4 3 0 4 1.500 1.500 1 3 .5 0-1.500 1-2.500-5-1-6.500-5.500-1-4 1-7-1.200-3 .5-7z" fill="#fff"/>'),
  linkedin: '<rect x="4" y="4" width="40" height="40" rx="5" fill="url(#g-blue)" stroke="#123b8c"/><path d="M12 19h5v17h-5zM21 19h5v2.500q2-3 6-3 6 0 6 7.500v10h-5v-9q0-4-3-4-4 0-4 4.500V36h-5z" fill="#fff"/><circle cx="14.500" cy="13.500" r="3" fill="#fff"/>',
  phone: '<rect x="13" y="3" width="22" height="42" rx="4" fill="url(#g-dark)" stroke="#000"/><rect x="16" y="9" width="16" height="14" fill="#b6e39a"/>' + [0, 1, 2].flatMap((c) => [0, 1, 2, 3].map((r) => `<rect x="${16 + c * 5.700}" y="${26 + r * 4.400}" width="4.500" height="3" rx="1" fill="#dbe2ec"/>`)).join(''),
  camera: '<path d="M4 15h9l4-6h14l4 6h9v25H4z" fill="url(#g-steel)" stroke="#39445a" stroke-width="1.200"/><circle cx="24" cy="26" r="10" fill="url(#g-dark)" stroke="#fff" stroke-width="2"/><circle cx="24" cy="26" r="5" fill="url(#g-screen)"/>',
  star: '<path d="M24 3l6.300 14 15 1.700-11.300 10L37.300 44 24 36 10.700 44 14 28.700 2.700 18.700l15-1.700z" fill="url(#g-gold)" stroke="#8f5c04" stroke-width="1.200"/>',
  key: '<circle cx="15" cy="16" r="11" fill="url(#g-gold)" stroke="#8f5c04" stroke-width="1.200"/><circle cx="12" cy="13" r="3.500" fill="#fff" stroke="#8f5c04"/><path d="M22 23l19 19h-7l-2-4-4-1-1-4-4-1-4-4z" fill="url(#g-gold)" stroke="#8f5c04" stroke-width="1.200"/>',
  chip: '<rect x="10" y="10" width="28" height="28" rx="2" fill="url(#g-green)" stroke="#1f6b10"/><rect x="17" y="17" width="14" height="14" fill="url(#g-dark)"/><path d="M15 5v5M24 5v5M33 5v5M15 38v5M24 38v5M33 38v5M5 15h5M5 24h5M5 33h5M38 15h5M38 24h5M38 33h5" stroke="#b97a05" stroke-width="2.500"/>',
  database: '<path d="M7 11v26q0 6 17 6t17-6V11z" fill="url(#g-steel)" stroke="#4d5b75" stroke-width="1.200"/><path d="M7 20q0 6 17 6t17-6M7 29q0 6 17 6t17-6" fill="none" stroke="#4d5b75"/><ellipse cx="24" cy="11" rx="17" ry="6" fill="url(#g-silver)" stroke="#4d5b75" stroke-width="1.200"/>',
  code: paper('<path d="M20 21l-6 6 6 6M28 21l6 6-6 6M26 18l-4 18" fill="none" stroke="#2c65c9" stroke-width="2.400"/>'),
  tools: '<path d="M6 40L25 19l4 4L10 44q-3 1-4-1t0-3z" fill="url(#g-orange)" stroke="#8a4a08"/><path d="M24 12q-1-8 8-9l-3 6 4 5 7-2q1 9-8 9-3 0-5-2z" fill="url(#g-steel)" stroke="#39445a"/><path d="M8 5l6 2 16 18-3 3L9 12z" fill="url(#g-steel)" stroke="#39445a"/><path d="M31 27l12 12q0 5-4 5L27 31z" fill="url(#g-blue)" stroke="#123b8c"/>',
  // System
  error: disc('g-red', '#7c0f04', '<path d="M16 16l16 16M32 16L16 32" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'),
  warning: '<path d="M24 4L46 43H2z" fill="url(#g-gold)" stroke="#8f5c04" stroke-width="1.600" stroke-linejoin="round"/><path d="M22 16h4.600l-1 15h-2.700z" fill="#111"/><circle cx="24.300" cy="36.500" r="2.700" fill="#111"/>',
  info: '<path d="M24 3a19 17 0 1 0 6 33l1 10 7-14A19 17 0 0 0 24 3z" fill="url(#g-paper)" stroke="#7d95bf" stroke-width="1.300"/><circle cx="24" cy="12" r="2.800" fill="#1c52c4"/><path d="M20 17h6v11h3v2.500h-9V28h2v-8h-2z" fill="#1c52c4"/>',
  question: '<path d="M24 3a19 17 0 1 0 6 33l1 10 7-14A19 17 0 0 0 24 3z" fill="url(#g-paper)" stroke="#7d95bf" stroke-width="1.300"/><path d="M18 16q0-6 6-6t6 5.500q0 3.300-3.400 5-1.600 1-1.600 3.500" fill="none" stroke="#1c52c4" stroke-width="3.600"/><circle cx="25" cy="29" r="2.300" fill="#1c52c4"/>',
  shield: '<path d="M24 3l17 5q1 26-17 37Q6 34 7 8z" fill="url(#g-green)" stroke="#1f6b10" stroke-width="1.300"/><path d="M15 23l7 8 12-15" fill="none" stroke="#fff" stroke-width="4.500"/>',
  power: '<rect x="4" y="4" width="40" height="40" rx="7" fill="url(#g-red)" stroke="#fff" stroke-width="2.500"/><path d="M24 12v12" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/><path d="M16 17a11 11 0 1 0 16 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  restart: '<rect x="4" y="4" width="40" height="40" rx="7" fill="url(#g-green)" stroke="#fff" stroke-width="2.500"/><path d="M34 17a12 12 0 1 0 2 9" fill="none" stroke="#fff" stroke-width="4"/><path d="M37 9v11H26z" fill="#fff"/>',
  standby: '<rect x="4" y="4" width="40" height="40" rx="7" fill="url(#g-gold)" stroke="#fff" stroke-width="2.500"/><path d="M29 11a14 14 0 1 0 8 20 13 13 0 0 1-8-20z" fill="#fff"/>',
  logoff: '<rect x="4" y="4" width="40" height="40" rx="7" fill="url(#g-orange)" stroke="#fff" stroke-width="2.500"/><circle cx="17" cy="18" r="6" fill="none" stroke="#fff" stroke-width="4"/><path d="M21 22l14 14M30 31l4-4" stroke="#fff" stroke-width="4"/>',
  back: disc('g-green', '#1f6b10', '<path d="M26 12L13 24l13 12v-7h10V19H26z" fill="#fff"/>'),
  forward: disc('g-green', '#1f6b10', '<path d="M22 12l13 12-13 12v-7H12V19h10z" fill="#fff"/>'),
  up: folder('<path d="M24 4l9 10h-5v10h-8V14h-5z" fill="url(#g-green)" stroke="#1f6b10"/>'),
  stop: paper('<path d="M17 21l14 14M31 21L17 35" stroke="#d6301a" stroke-width="4"/>'),
  refresh: paper('<path d="M31 24a8 8 0 1 0 1 6" fill="none" stroke="#2c8a18" stroke-width="3"/><path d="M34 17v9h-8z" fill="#2c8a18"/>'),
  home: '<path d="M10 22h28v21H10z" fill="url(#g-paper)" stroke="#6f86ad" stroke-width="1.200"/><path d="M3 25L24 5l21 20-3 3-18-17L6 28z" fill="url(#g-red)" stroke="#7c0f04"/><rect x="20" y="29" width="9" height="14" fill="url(#g-brown)"/>',
  go: '<rect x="3" y="3" width="42" height="42" rx="6" fill="url(#g-green)" stroke="#1f6b10" stroke-width="2"/><path d="M24 11l13 13-13 13v-8H10V19h14z" fill="#fff"/>',
  views: '<rect x="5" y="7" width="38" height="34" rx="2" fill="#fff" stroke="#6f86ad" stroke-width="1.300"/><rect x="5" y="7" width="38" height="7" fill="url(#g-blue)"/><rect x="10" y="19" width="8" height="7" fill="url(#g-orange)"/><rect x="21" y="19" width="8" height="7" fill="url(#g-green)"/><rect x="32" y="19" width="7" height="7" fill="url(#g-blue)"/><rect x="10" y="30" width="8" height="7" fill="url(#g-purple)"/><rect x="21" y="30" width="8" height="7" fill="url(#g-red)"/>',
  send: '<path d="M4 14h30v22H4z" fill="url(#g-paper)" stroke="#5f79a8" stroke-width="1.200"/><path d="M4 14l15 12 15-12" fill="none" stroke="#5f79a8"/><path d="M33 20l12 10-12 10v-6H22v-8h11z" fill="url(#g-green)" stroke="#1f6b10"/>',
  trash: '<path d="M14 14l20 24M34 12L12 38" stroke="#d6301a" stroke-width="6" stroke-linecap="round"/>',
  // Guestbook buddies
  duck: '<rect width="48" height="48" fill="url(#g-screen)"/><path d="M10 34q-2-9 6-9 6 1 9-2-6-12 4-15 11-1 10 10 0 4-3 6 4 14-9 15-14 1-17-5z" fill="url(#g-gold)" stroke="#8f5c04"/><path d="M38 15l8 2-7 5z" fill="url(#g-orange)"/><circle cx="33" cy="14" r="1.800"/><path d="M0 40q12-4 24 0t24 0v8H0z" fill="#8fd0ff"/>',
  chess: '<rect width="48" height="48" fill="url(#g-brown)"/><path d="M0 0h24v24H0zM24 24h24v24H24z" fill="#f3dcb5"/><path d="M14 41h22v-4h-3q2-24-13-29l-1 5q-9 5-8 13l4 2q6-4 8-4-7 6-7 13h-2z" fill="url(#g-silver)" stroke="#333" stroke-width="1.200"/><circle cx="20" cy="17" r="1.500"/>',
  fish: '<rect width="48" height="48" fill="url(#g-teal)"/><path d="M7 24q13-15 26 0l9-8q-2 8 0 16l-9-8Q20 39 7 24z" fill="url(#g-orange)" stroke="#8a4a08"/><circle cx="15" cy="22" r="2.200"/><circle cx="8" cy="12" r="2" fill="#fff" opacity=".7"/><circle cx="12" cy="7" r="1.400" fill="#fff" opacity=".7"/>',
  car: '<rect width="48" height="48" fill="url(#g-green)"/><rect y="32" width="48" height="16" fill="#555"/><path d="M4 32q0-7 8-8l5-8h14l6 8q8 0 8 8v3H4z" fill="url(#g-red)" stroke="#7c0f04"/><path d="M19 18h4v6h-8zM25 18h5l4 6h-9z" fill="#cfe8ff"/><circle cx="13" cy="35" r="4.500" fill="#222" stroke="#ccc" stroke-width="1.500"/><circle cx="35" cy="35" r="4.500" fill="#222" stroke="#ccc" stroke-width="1.500"/>',
  guitar: '<rect width="48" height="48" fill="url(#g-purple)"/><path d="M27 21L41 5l3 3-14 16z" fill="url(#g-brown)"/><path d="M29 19q4 5-2 10 0 12-12 12T5 31q0-9 10-10 6-7 14-2z" fill="url(#g-orange)" stroke="#5a3614" stroke-width="1.200"/><circle cx="20" cy="27" r="4" fill="#3a210a"/>',
  rocket: '<rect width="48" height="48" fill="#0b1540"/><circle cx="8" cy="10" r="1.200" fill="#fff"/><circle cx="40" cy="36" r="1.200" fill="#fff"/><circle cx="12" cy="38" r="1" fill="#fff"/><path d="M24 4q10 9 8 27H16Q14 13 24 4z" fill="url(#g-silver)" stroke="#555"/><circle cx="24" cy="18" r="4" fill="url(#g-screen)" stroke="#444"/><path d="M16 24l-6 10 7-2zM32 24l6 10-7-2z" fill="url(#g-red)"/><path d="M19 32h10l-5 12z" fill="url(#g-gold)"/>',
  cat: '<rect width="48" height="48" fill="url(#g-orange)"/><path d="M8 8l9 6h14l9-6v20q-2 14-16 14T8 28z" fill="url(#g-dark)"/><ellipse cx="17" cy="25" rx="4" ry="5" fill="#b9ff6b"/><ellipse cx="31" cy="25" rx="4" ry="5" fill="#b9ff6b"/><ellipse cx="17" cy="25" rx="1.200" ry="4"/><ellipse cx="31" cy="25" rx="1.200" ry="4"/><path d="M22 32h4l-2 2.500z" fill="#ff9db0"/>',
  'face-ready': '<circle cx="24" cy="24" r="21" fill="#ffe000" stroke="#000" stroke-width="2.500"/><circle cx="16" cy="19" r="3"/><circle cx="32" cy="19" r="3"/><path d="M13 29q11 12 22 0" fill="none" stroke="#000" stroke-width="2.800"/>',
  'face-press': '<circle cx="24" cy="24" r="21" fill="#ffe000" stroke="#000" stroke-width="2.500"/><circle cx="16" cy="18" r="3"/><circle cx="32" cy="18" r="3"/><circle cx="24" cy="33" r="5" fill="none" stroke="#000" stroke-width="2.800"/>',
  'face-won': '<circle cx="24" cy="24" r="21" fill="#ffe000" stroke="#000" stroke-width="2.500"/><path d="M6 15h36v3h-3q-1 9-8 9t-7-9q0 9-7 9t-8-9H6z"/><path d="M15 33q9 7 18 0" fill="none" stroke="#000" stroke-width="2.800"/>',
  'face-lost': '<circle cx="24" cy="24" r="21" fill="#ffe000" stroke="#000" stroke-width="2.500"/><path d="M12 15l7 7M19 15l-7 7M29 15l7 7M36 15l-7 7M14 36q10-11 20 0" fill="none" stroke="#000" stroke-width="2.800"/>',
  'cell-mine': '<path d="M24 4v40M4 24h40M10 10l28 28M38 10L10 38" stroke="#000" stroke-width="4"/><circle cx="24" cy="24" r="13"/><circle cx="19" cy="19" r="4" fill="#fff"/>',
  'cell-flag': '<path d="M25 6v18L8 15z" fill="#e00000"/><path d="M25 6h4v28h-4zM16 34h20v4H16zM11 38h30v5H11z"/>',
  coffee: '<path d="M16 5q-4 4 0 8M24 3q-4 5 0 10M32 5q-4 4 0 8" fill="none" stroke="#b9c4d6" stroke-width="2.500" stroke-linecap="round"/><path d="M37 21h3a6 6 0 0 1 0 13h-5" fill="none" stroke="#8d9bb5" stroke-width="3.500"/><path d="M8 16h30v15q0 10-10 10H18Q8 41 8 31z" fill="#fff" stroke="#6c7b98" stroke-width="1.500"/><ellipse cx="23" cy="17" rx="15" ry="3.500" fill="#6b3f1d" stroke="#6c7b98"/>',
  clock: '<circle cx="24" cy="24" r="20" fill="#3f74d9" stroke="#1d3f8f" stroke-width="1.500"/><circle cx="24" cy="24" r="15.500" fill="#fff"/><path d="M24 11v3M24 34v3M11 24h3M34 24h3" stroke="#1d3f8f" stroke-width="2"/><path d="M24 14v10l7 5" fill="none" stroke="#222" stroke-width="2.500" stroke-linecap="round"/>',
  flower: '<rect width="48" height="48" fill="url(#g-green)"/>' + [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="24" cy="12" rx="6.500" ry="9.500" transform="rotate(${a} 24 24)" fill="#fff" stroke="#c9b8e8"/>`).join('') + '<circle cx="24" cy="24" r="7" fill="url(#g-gold)" stroke="#8f5c04"/>',
};

export type IconName = string;
export const AVATARS = ['duck', 'chess', 'fish', 'car', 'guitar', 'rocket', 'cat', 'flower'];
export const ICON_NAMES = Object.keys(SYMBOLS);

const SPRITE = `<defs>${DEFS}</defs>${Object.entries(SYMBOLS).map(([name, inner]) => `<symbol id="i-${name}" viewBox="0 0 48 48">${inner}</symbol>`).join('')}`;

/** Mounted once, near the root. */
export const IconSprite = memo(function IconSprite() {
  return <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }} dangerouslySetInnerHTML={{ __html: SPRITE }} />;
});

/** Built-in icon by name, or any image URL. A URL that fails falls back. */
export function Icon({ name, size = 16, fallback = 'exe', style, className = '' }: { name: IconName; size?: number; fallback?: IconName; style?: CSSProperties; className?: string }) {
  const [broken, setBroken] = useState('');
  if (!(name in SYMBOLS) && name && broken !== name) {
    return <img className={`icon ${className}`} src={name} alt="" width={size} height={size} style={style} draggable={false} onError={() => setBroken(name)} />;
  }
  return <svg className={`icon ${className}`} width={size} height={size} style={style} aria-hidden="true"><use href={`#i-${name in SYMBOLS ? name : fallback}`} /></svg>;
}

/** The four-colour flag on the Start button. */
export function Flag({ size = 20 }: { size?: number }) {
  return <svg className="flag" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M7 9q8-5 16-1l-3 15q-8-4-16 0z" fill="#f0592b" /><path d="M26 9q8 4 17-1l-3 15q-9 5-17 1z" fill="#7fc241" />
    <path d="M3 27q8-5 16-1l-3 15q-8-4-15 0z" fill="#3f8cf0" /><path d="M22 27q8 4 17-1l-3 15q-9 5-17 1z" fill="#ffc526" />
  </svg>;
}

const GLYPHS: Record<string, string> = {
  play: '<path d="M4 2l10 6-10 6z"/>', pause: '<path d="M3 2h4v12H3zM9 2h4v12H9z"/>', stop: '<path d="M3 3h10v10H3z"/>',
  prev: '<path d="M2 2h2v12H2zM14 2v12L5 8z"/>', next: '<path d="M12 2h2v12h-2zM2 2v12l9-6z"/>',
  collapse: '<path d="M4 8l4-4 4 4M4 13l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.700"/>', expand: '<path d="M4 3l4 4 4-4M4 8l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.700"/>',
  back: '<path d="M11 2v12L4 8z"/>', forward: '<path d="M5 2v12l7-6z"/>',
  rotate: '<path d="M13 8a5 5 0 1 1-2-4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 5h5V0z"/>',
  pencil: '<path d="M2 14l1-4 8-8 3 3-8 8z" fill="#ffd34d" stroke="#000"/><path d="M2 14l.6-2.400L4.400 13.400z"/>',
  brush: '<path d="M8 8l5-7 2 2-6 6z" fill="#c98a3a" stroke="#000" stroke-width=".7"/><path d="M8 8l1.500 1.500C9 13 6 15 1 14c2-1 2-5 7-6z" fill="#d33"/>',
  spray: '<path d="M7 6h6v9H7z" fill="#5a9be0" stroke="#000"/><path d="M8 3h4v3H8z" fill="#ccc" stroke="#000"/><path d="M1 2h1v1H1zM4 1h1v1H4zM3 4h1v1H3zM1 6h1v1H1zM5 3h1v1H5zM5 6h1v1H5z"/>',
  eraser: '<path d="M1 11l6-7h7l-6 7z" fill="#ffd9e0" stroke="#000"/><path d="M1 11h7v3H1zM8 11l6-7v3l-6 7z" fill="#e88fa4" stroke="#000"/>',
  fill: '<path d="M7 2l6 6-6 5-5-5z" fill="#eee" stroke="#000"/><path d="M4 8h9l-6 5z" fill="#2a6fe0"/><path d="M14 9c2 3 1 5 0 5s-2-2 0-5z" fill="#2a6fe0"/>',
  line: '<path d="M2 2l12 12" stroke="#000" stroke-width="1.500"/>', rect: '<path d="M2 4h12v8H2z" fill="none" stroke="#000" stroke-width="1.500"/>',
  oval: '<ellipse cx="8" cy="8" rx="6.500" ry="4.500" fill="none" stroke="#000" stroke-width="1.500"/>', text: '<path d="M3 14L7 2h2l4 12h-2l-1-3H6l-1 3zM6.600 9h2.800L8 4.600z"/>',
  pick: '<path d="M2 14l1-3 6-6 2 2-6 6z" fill="#bfe3ff" stroke="#000"/><path d="M8 4l4 4M10 5l3-3" stroke="#000" stroke-width="2.500"/>',
};
/** Small monochrome symbols, drawn so they never depend on the visitor's fonts. */
export function Glyph({ name, size = 14 }: { name: string; size?: number }) {
  return <svg className="glyph" width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GLYPHS[name] }} />;
}
