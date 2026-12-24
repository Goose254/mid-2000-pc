import { Disc, Picture } from './art';

/** Ce que l'on montre quand la page s'est fait connaître : une vignette par exploit. */
export const PRESS: Record<string, React.ReactElement> = {
  directory: (
    <Picture>
      <path d="M7 5h27q3 0 3 3v28H10q-3 0-3-3z" fill="#ffd21f" stroke="#8a6200" />
      <path d="M7 33q0-3 3-3h27" fill="none" stroke="#8a6200" />
      <text x="22" y="21" fontSize="11" fill="#8a1c00">A-Z</text>
    </Picture>
  ),
  netscape: (
    <Picture>
      <rect x="4" y="3" width="36" height="34" fill="#0d6b78" stroke="#063b43" />
      <path d="M4 28q18-9 36 0v9H4z" fill="#07343c" />
      <text x="22" y="27" fontSize="23" fill="#fff" fontFamily="Times New Roman, serif">N</text>
    </Picture>
  ),
  signature: (
    <Picture>
      <path d="M3 31q6-9 9 0t8-2 8 2 12-3" fill="none" stroke="#003399" strokeWidth="2" />
      <path d="M18 27 35 5l5 4-17 21-6 2z" fill="#ff7a1f" stroke="#7d3300" />
    </Picture>
  ),
  chain: (
    <Picture>
      {[[2, 3], [9, 10], [16, 17]].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} ${y}h26v19H${x}z`} fill="#fff" stroke="#667" />
          <path d={`M${x} ${y}l13 11 13-11`} fill="none" stroke="#667" />
        </g>
      ))}
    </Picture>
  ),
  sticker: (
    <Picture>
      <path d="M8 4h28v32H8z" fill="#3a8fd0" stroke="#1c4c74" />
      <path d="M8 4h4v32H8z" fill="#1c4c74" />
      <path d="M24 10l2.5 6 6.5 .5-5 4.2 1.6 6.3-5.6-3.4-5.6 3.4 1.6-6.3-5-4.2 6.5-.5z" fill="#ffe14a" stroke="#fff" />
    </Picture>
  ),
  blackboard: (
    <Picture>
      <rect x="2" y="6" width="40" height="26" fill="#17553a" stroke="#9b6a34" strokeWidth="3" />
      <text x="22" y="20" fontSize="9" fill="#eef7ef">www.</text>
      <path d="M10 25h22" stroke="#eef7ef" strokeDasharray="3 1.5" />
    </Picture>
  ),
  cdrom: <Disc color="#d8e0ea" />,
  minitel: (
    <Picture>
      <path d="M6 3h32v24H6z" fill="#b9a686" stroke="#6b5a3d" />
      <path d="M10 6h24v17H10z" fill="#111" />
      <path d="M13 10h9M13 13h17M13 16h12M13 19h6" stroke="#e8e8e8" strokeWidth="1.5" />
      <path d="M4 27h36l2 10H2z" fill="#c9b796" stroke="#6b5a3d" />
      <path d="M8 31h28M7 34h30" stroke="#6b5a3d" strokeDasharray="2.5 1.5" strokeWidth="1.5" />
    </Picture>
  ),
  radio: (
    <Picture>
      <path d="M12 12 32 2" stroke="#777" strokeWidth="1.5" />
      <rect x="3" y="12" width="38" height="24" rx="3" fill="#c8372d" stroke="#6f150f" />
      <circle cx="14" cy="24" r="8" fill="#2b2b2b" />
      <circle cx="14" cy="24" r="3" fill="#666" />
      <path d="M26 17h12v6H26z" fill="#ffe9b0" />
      <path d="M33 17v6" stroke="#c00" />
      <circle cx="29" cy="30" r="2.5" fill="#eee" />
      <circle cx="36" cy="30" r="2.5" fill="#eee" />
    </Picture>
  ),
  burned: (
    <Disc color="#8fd1a3">
      <path d="M9 11q4-4 8 0t9-3" fill="none" stroke="#123" strokeWidth="1.5" />
    </Disc>
  ),
  tshirt: (
    <Picture>
      <path d="M14 4q8 5 16 0l12 8-5 9-5-3v19H12V18l-5 3-5-9z" fill="#fff" stroke="#667" />
      <text x="22" y="25" fontSize="8" fill="#c8102e">www</text>
    </Picture>
  ),
  newspaper: (
    <Picture>
      <path d="M4 3h32v34H4z" fill="#f4f0e2" stroke="#777" />
      <path d="M8 8h24" stroke="#222" strokeWidth="3.5" />
      <path d="M8 14h11v9H8z" fill="#9db3c8" />
      <path d="M22 15h10M22 18h10M22 21h10M8 27h24M8 30h24M8 33h17" stroke="#8a8676" />
    </Picture>
  ),
  tv: (
    <Picture>
      <path d="M22 11 13 1M22 11l10-9" stroke="#555" strokeWidth="1.5" />
      <rect x="3" y="11" width="38" height="25" rx="3" fill="#7a5230" stroke="#3f2713" />
      <rect className="static" x="7" y="14" width="24" height="19" rx="4" fill="#b8dcff" stroke="#222" />
      <path d="M11 28q3-7 8-7t8 7z" fill="#335" />
      <circle cx="19" cy="19" r="3" fill="#335" />
      <circle cx="36" cy="18" r="2" fill="#e8d6b0" />
      <circle cx="36" cy="25" r="2" fill="#e8d6b0" />
    </Picture>
  ),
  translation: (
    <Picture>
      <rect x="3" y="5" width="21" height="21" fill="#003399" stroke="#fff" />
      <rect x="20" y="14" width="21" height="21" fill="#c8102e" stroke="#fff" />
      <text x="13.5" y="21" fontSize="15" fill="#fff">A</text>
      <text x="30.5" y="30" fontSize="14" fill="#fff">文</text>
    </Picture>
  ),
  parliament: (
    <Picture>
      <path d="M22 3 41 14H3z" fill="#efe6cc" stroke="#8a7d58" />
      <path d="M5 32h34v5H5z" fill="#efe6cc" stroke="#8a7d58" />
      <path d="M8 16v15M15 16v15M22 16v15M29 16v15M36 16v15" stroke="#cbbf98" strokeWidth="4" />
      <path d="M22 3v-3" stroke="#555" />
    </Picture>
  ),
  moon: (
    <Picture>
      <rect width="44" height="40" fill="#070b24" />
      <circle cx="22" cy="20" r="16" fill="#e9e4cf" />
      <circle cx="13" cy="13" r="3" fill="#cfc8ad" />
      <circle cx="30" cy="11" r="2" fill="#cfc8ad" />
      <circle cx="28" cy="30" r="3.5" fill="#cfc8ad" />
      <text x="22" y="24" fontSize="10" fill="#8a1c00" transform="rotate(-12 22 20)">www</text>
    </Picture>
  ),
  aliens: (
    <Picture>
      <path d="M16 8 11 1M28 8l5-7" stroke="#3b8a2e" strokeWidth="2" />
      <circle cx="11" cy="2" r="2" fill="#b6ff7a" />
      <circle cx="33" cy="2" r="2" fill="#b6ff7a" />
      <path d="M22 6q15 0 15 13 0 8-8 15-7 6-14 0-8-7-8-15Q7 6 22 6z" fill="#7be35a" stroke="#2c6b21" />
      <path d="M11 18q8 0 9 8-9 0-9-8zM33 18q-8 0-9 8 9 0 9-8z" fill="#111" />
      <path d="M19 32q3 2 6 0" fill="none" stroke="#2c6b21" />
    </Picture>
  ),
};
