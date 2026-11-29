/** A generic phone, drawn here from scratch (no manufacturer's artwork). 450 x 920, with a 402 x 874
    screen at 24, 23. Used live by Device.astro and by the still renders in playground-sims. */
export type Finish = 'sage' | 'mist' | 'lavender' | 'black';

const METAL: Record<Finish, [string, string, string, string]> = {
  // edge, light, mid, button
  sage: ['#8f9c84', '#e3ebda', '#b4c0a6', '#a3b095'],
  mist: ['#7f96b8', '#dde8f6', '#a9bddb', '#93aacb'],
  lavender: ['#a394b8', '#efe7f7', '#c9bbdb', '#b5a6c8'],
  black: ['#1b1c1f', '#6d7077', '#36383d', '#2b2d31'],
};

export function deviceSvg(finish: Finish, id = finish as string): string {
  const [edge, light, mid, button] = METAL[finish];
  const rr = (x: number, y: number, w: number, h: number, r: number) =>
    `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`;
  const hole = rr(24, 23, 402, 874, 58);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 920" fill="none"><defs>
<linearGradient id="d-${id}-m" x1="3" y1="0" x2="447" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="${edge}"/><stop offset=".008" stop-color="${light}"/><stop offset=".02" stop-color="${mid}"/><stop offset=".5" stop-color="${light}"/><stop offset=".98" stop-color="${mid}"/><stop offset=".992" stop-color="${light}"/><stop offset="1" stop-color="${edge}"/></linearGradient>
<linearGradient id="d-${id}-b" x1="0" y1="0" x2="1" y2="0"><stop stop-color="${edge}"/><stop offset=".5" stop-color="${light}"/><stop offset="1" stop-color="${button}"/></linearGradient></defs>
<g fill="url(#d-${id}-b)"><rect x="0" y="196" width="6" height="36" rx="2"/><rect x="0" y="266" width="6" height="66" rx="2"/><rect x="0" y="350" width="6" height="66" rx="2"/><rect x="444" y="290" width="6" height="104" rx="2"/></g>
<path fill-rule="evenodd" fill="url(#d-${id}-m)" d="${rr(3, 1, 444, 918, 79)}${hole}"/>
<path fill-rule="evenodd" fill="${edge}" opacity=".55" d="${rr(8, 6, 434, 908, 74)}${hole}"/>
<path fill-rule="evenodd" fill="#050506" d="${rr(9.5, 7.5, 431, 905, 72.5)}${hole}"/>
<rect x="162" y="36" width="126" height="38" rx="19" fill="#050506"/><circle cx="269" cy="55" r="5.5" fill="#0e1426"/><circle cx="269" cy="55" r="2" fill="#1d2b52"/></svg>`;
}
