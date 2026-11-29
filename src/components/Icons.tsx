// Ícones próprios (traço navy, preenchimento amarelo) — sem marcas de terceiros.
type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const IconSearch = ({ className = "h-5 w-5" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>);
export const IconUser = ({ className = "h-6 w-6" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>);
export const IconHeart = ({ className = "h-6 w-6", filled = false }: P & { filled?: boolean }) => (<svg viewBox="0 0 24 24" className={className} {...base} fill={filled ? "currentColor" : "none"} aria-hidden><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z" /></svg>);
export const IconCart = ({ className = "h-6 w-6" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="M3 4h2l2.4 11h10.8L21 8H6.2" /><circle cx="9" cy="20" r="1.5" /><circle cx="17" cy="20" r="1.5" /></svg>);
export const IconMenu = ({ className = "h-6 w-6" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="M4 6h16M4 12h16M4 18h16" /></svg>);
export const IconClose = ({ className = "h-6 w-6" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const IconHome = ({ className = "h-5 w-5" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></svg>);
export const IconGift = ({ className = "h-5 w-5" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v9h14v-9M12 8v13M12 8c-2-4-6-4-6-1s6 1 6 1Zm0 0c2-4 6-4 6-1s-6 1-6 1Z" /></svg>);
export const IconTag = ({ className = "h-5 w-5" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.5" /></svg>);
export const IconStar = ({ className = "h-5 w-5" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.4l-5.6 2.9 1.1-6.2L3 9.7l6.2-.9L12 3Z" /></svg>);
export const IconCalendar = ({ className = "h-5 w-5" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" /></svg>);
export const IconTruck = ({ className = "h-7 w-7" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="M2 6h11v10H2zM13 9h4l4 4v3h-8" /><circle cx="6" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></svg>);
export const IconShield = ({ className = "h-7 w-7" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>);
export const IconCard = ({ className = "h-7 w-7" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h4" /></svg>);
export const IconBox = ({ className = "h-7 w-7" }: P) => (<svg viewBox="0 0 24 24" className={className} {...base} aria-hidden><path d="m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Z" /><path d="m3 7.5 9 4.5 9-4.5M12 12v9" /></svg>);
export const IconWhats = ({ className = "h-7 w-7" }: P) => (<svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3Z" /></svg>);

// Ícones das categorias (ilustrados, 2 cores)
const cat = { stroke: "#0E2354", strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
export function CategoryIcon({ icon, className = "h-10 w-10" }: { icon: string | null; className?: string }) {
  switch (icon) {
    case "bola":
      return (<svg viewBox="0 0 40 40" className={className} aria-hidden><circle cx="20" cy="20" r="16" fill="#fff" {...cat} /><path d="m20 13 6 4.3-2.3 7h-7.4l-2.3-7Z" fill="#0E2354" /><path d="M20 13V4.5M26 17.3l8-2.7M23.7 24.3l5 6.8M16.3 24.3l-5 6.8M14 17.3l-8-2.7" {...cat} fill="none" /></svg>);
    case "controle":
      return (<svg viewBox="0 0 40 40" className={className} aria-hidden><path d="M8 14c1-3 4-3 6-3h12c2 0 5 0 6 3l3 12c1 4-3 6-5 3l-3-4H13l-3 4c-2 3-6 1-5-3Z" fill="#fff" {...cat} /><path d="M12 17v6M9 20h6" {...cat} fill="none" /><circle cx="27" cy="18" r="1.8" fill="#FFC20E" {...cat} /><circle cx="30.5" cy="21.5" r="1.8" fill="#FFC20E" {...cat} /></svg>);
    case "cinturao":
      return (<svg viewBox="0 0 40 40" className={className} aria-hidden><rect x="2" y="16" width="36" height="9" rx="4" fill="#2B2B38" {...cat} /><path d="M12 10h16l3 10.5-3 10.5H12l-3-10.5Z" fill="#FFC20E" {...cat} /><path d="m15 17 2 4 3-4 3 4 2-4-1 7h-8Z" fill="#fff" {...cat} /></svg>);
    case "squish":
      return (<svg viewBox="0 0 40 40" className={className} aria-hidden><path d="M7 15c-1-5 2-7 5-5l3 2c3-1 7-1 10 0l3-2c3-2 6 0 5 5 2 4 2 9-1 12-3 4-8 5-12 5s-9-1-12-5c-3-3-3-8-1-12Z" fill="#FFD7E8" {...cat} /><circle cx="15" cy="21" r="1.6" fill="#0E2354" /><circle cx="25" cy="21" r="1.6" fill="#0E2354" /><path d="M18 24.5q2 2 4 0" fill="none" {...cat} /></svg>);
    case "cubo":
      return (<svg viewBox="0 0 40 40" className={className} aria-hidden><path d="M8 12 20 6l12 6v15l-12 7-12-7Z" fill="#FFC20E" {...cat} /><path d="m8 12 12 6 12-6M20 18v16" fill="none" {...cat} /><path d="m14 15 12-6M8 19.5l12 6 12-6M14 9.5v18M26 9.5v18" fill="none" {...cat} strokeWidth={1.2} /><path d="M8 12v7.5l12 6V18Z" fill="#FF6B6B" opacity=".85" /><path d="M32 12v7.5l-12 6V18Z" fill="#4DC9F6" opacity=".85" /></svg>);
    case "ciencia":
      return (<svg viewBox="0 0 40 40" className={className} aria-hidden><path d="M16 5h8M17 5v10L8 31c-1 2 0 4 2 4h20c2 0 3-2 2-4l-9-16V5" fill="#fff" {...cat} /><path d="M12 25h16l4 6c1 2 0 4-2 4H10c-2 0-3-2-2-4Z" fill="#FFC20E" {...cat} /><circle cx="18" cy="21" r="1.4" fill="#0E2354" /><circle cx="22" cy="17" r="1" fill="#0E2354" /></svg>);
    case "presente":
      return (<svg viewBox="0 0 40 40" className={className} aria-hidden><rect x="6" y="16" width="28" height="19" rx="2" fill="#fff" {...cat} /><rect x="4" y="11" width="32" height="7" rx="2" fill="#FFC20E" {...cat} /><path d="M20 11v24" {...cat} /><path d="M20 11c-3-6-10-6-8-1s8 1 8 1Zm0 0c3-6 10-6 8-1s-8 1-8 1Z" fill="#FFC20E" {...cat} /></svg>);
    default:
      return (<svg viewBox="0 0 40 40" className={className} aria-hidden><rect x="6" y="8" width="28" height="27" rx="3" fill="#fff" {...cat} /><path d="M6 15h28M13 5v6M27 5v6" fill="none" {...cat} /><circle cx="14" cy="22" r="1.6" fill="#0E2354" /><circle cx="20" cy="22" r="1.6" fill="#0E2354" /><circle cx="26" cy="22" r="1.6" fill="#0E2354" /><circle cx="14" cy="28" r="1.6" fill="#FFC20E" /><circle cx="20" cy="28" r="1.6" fill="#0E2354" /></svg>);
  }
}
