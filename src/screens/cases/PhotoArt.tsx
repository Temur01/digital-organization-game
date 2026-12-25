import type { ReactNode } from 'react';
import type { PhotoArtId } from '../../cases/types';

const ART: Record<PhotoArtId, ReactNode> = {
  archive: (
    <>
      <rect width="320" height="190" fill="#39404f" />
      <rect y="158" width="320" height="32" fill="#232834" />
      {[24, 124, 224].map((x) => (
        <g key={x}>
          <rect x={x} y="22" width="76" height="136" fill="#7a8597" />
          <rect x={x} y="22" width="76" height="5" fill="#97a2b3" />
          {[32, 74, 116].map((y) => (
            <g key={y}>
              <rect x={x + 6} y={y} width="64" height="36" fill="#667184" />
              <rect x={x + 16} y={y + 7} width="26" height="9" fill="#e9e3d2" />
              <rect x={x + 28} y={y + 24} width="20" height="4" fill="#2b313d" />
            </g>
          ))}
        </g>
      ))}
      <rect x="150" y="84" width="54" height="11" fill="#f1ead8" transform="rotate(-3 177 90)" />
      <circle cx="177" cy="90" r="7" fill="none" stroke="#3b5ba5" strokeWidth="2" />
      <path d="M190 116v-7a7 7 0 0 1 14 0v7" fill="none" stroke="#d8dde6" strokeWidth="3.5" />
      <rect x="185" y="115" width="24" height="18" rx="3" fill="#c79a3a" />
    </>
  ),
  cameraLabel: (
    <>
      <rect width="320" height="190" fill="#8a8f97" />
      <path d="M0 48h320M0 96h320M0 144h320M60 0v48M180 0v48M120 48v48M250 48v48M60 96v48M190 96v48M130 144v46" stroke="#767b84" strokeWidth="2" />
      <rect x="20" y="76" width="44" height="26" fill="#4a4f59" />
      <rect x="56" y="38" width="226" height="106" rx="16" fill="#eef0f3" />
      <rect x="56" y="38" width="30" height="106" rx="14" fill="#cfd4db" />
      <path d="M282 118c26 0 20 46 38 50" fill="none" stroke="#2a2e36" strokeWidth="7" />
      <rect x="102" y="56" width="160" height="70" fill="#fff" stroke="#b9bfc9" />
      <text x="112" y="74" fontSize="11" fontWeight="700" fill="#1d2430">
        IP-kamera DK-2
      </text>
      <text x="112" y="93" fontSize="12" fontFamily="monospace" fill="#1d2430">
        Login: admin
      </text>
      <text x="112" y="110" fontSize="12" fontFamily="monospace" fill="#1d2430">
        Parol: admin
      </text>
      <path d="M222 64h30v30h-30zM226 68h8v8h-8zM240 68h8v8h-8zM226 82h8v8h-8zM240 82h4v4h-4z" fill="#1d2430" fillRule="evenodd" />
    </>
  ),
  lockedScreen: (
    <>
      <rect width="320" height="190" fill="#4b4437" />
      <rect y="150" width="320" height="40" fill="#6d5b41" />
      <rect x="62" y="16" width="196" height="122" rx="6" fill="#15181f" />
      <rect x="70" y="24" width="180" height="106" fill="#5e1420" />
      <path d="M148 52v-7a12 12 0 0 1 24 0v7" fill="none" stroke="#fff" strokeWidth="4" />
      <rect x="142" y="51" width="36" height="25" rx="3" fill="#fff" />
      <text x="160" y="96" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">
        Fayllaringiz qulflandi
      </text>
      <text x="160" y="114" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#ffd2d8">
        18.09 03:10
      </text>
      <path d="M148 138h24l5 16h-34z" fill="#22262f" />
      <rect x="92" y="160" width="124" height="12" rx="3" fill="#22262f" />
      <rect x="270" y="132" width="24" height="30" rx="3" fill="#d9d4c7" />
      <path d="M294 139c13 0 13 16 0 16" fill="none" stroke="#d9d4c7" strokeWidth="4" />
    </>
  ),
  meeting: (
    <>
      <rect width="320" height="190" fill="#10141f" />
      <rect x="10" y="10" width="214" height="146" rx="5" fill="#3d4a5f" />
      <rect x="28" y="22" width="52" height="60" fill="#5b6b84" />
      <rect x="156" y="28" width="52" height="7" fill="#76624a" />
      <path d="M68 156c2-36 22-46 50-46s48 10 50 46z" fill="#1f2a44" />
      <path d="M108 110h20l-10 30z" fill="#e8ebf1" />
      <path d="M116 116h5l3 18-6 8-5-8z" fill="#8f2f3b" />
      <rect x="109" y="96" width="18" height="18" fill="#c18f6e" />
      <ellipse cx="118" cy="76" rx="24" ry="29" fill="#d3a182" />
      <path d="M93 72c-2-30 52-34 50 0-6-13-14-17-25-17s-20 5-25 17z" fill="#2a2320" />
      <path d="M104 72h9M123 72h9" stroke="#2a2320" strokeWidth="3" />
      <path d="M109 91h18" stroke="#8a4b40" strokeWidth="3" />
      <path d="M94 62h-9M146 70h10M92 84h-12M145 90h9M96 96h-8" stroke="#d3a182" strokeWidth="4" opacity=".55" />
      <path d="M126 84h22v5h-22zM88 78h18v4H88z" fill="#e2b89c" opacity=".7" />
      <rect x="16" y="134" width="108" height="16" fill="#0b0e16" opacity=".8" />
      <text x="22" y="146" fontSize="10" fill="#fff">
        Rustam Ergashev
      </text>
      <rect x="232" y="10" width="78" height="60" rx="4" fill="#4a4056" />
      <circle cx="271" cy="34" r="10" fill="#dcb094" />
      <path d="M260 34c-2-18 24-18 22 0 3 8 2 14 2 14h-5V32h-16v16h-5s0-8 2-14z" fill="#3a2620" />
      <path d="M252 70c1-15 9-20 19-20s18 5 19 20z" fill="#6d8a7c" />
      <rect x="110" y="164" width="100" height="18" rx="9" fill="#232a3a" />
      <circle cx="130" cy="173" r="5" fill="#8d97ab" />
      <circle cx="160" cy="173" r="5" fill="#e0475b" />
      <circle cx="190" cy="173" r="5" fill="#8d97ab" />
    </>
  ),
};

/** Oddiy chizma; mazmuni rasm ostidagi matnda to‘liq yozilgan */
export function PhotoArt({ art }: { art: PhotoArtId }) {
  return (
    <svg viewBox="0 0 320 190" aria-hidden="true">
      {ART[art]}
    </svg>
  );
}
