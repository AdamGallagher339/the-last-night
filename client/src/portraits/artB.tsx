import { Bust, SKIN } from './Bust';

export const Socialite = () => (
  <Bust
    bg="#46301f"
    skin={SKIN.fair}
    cloth="#d7c9a8"
    lips="#9c2a3a"
    back={<path d="M30 52q-4 14 4 26h32q8-12 4-26q-4 6-20 6t-20-6Z" fill="#5a3a22" />}
    outfit={<><path d="M8 100q4-14 22-16q20 12 40 0q18 2 22 16l-6 20H14Z" fill="#7d6a58" /><path d="M20 90q6-4 12 0M68 90q6-4 12 0M30 100q4-4 10 0M60 100q4-4 10 0" stroke="#4a3a2c" strokeWidth="1.5" fill="none" /><path d="M32 84q18 18 36 0" stroke="#efe6d2" strokeWidth="2.6" fill="none" strokeDasharray="0.1 3.4" strokeLinecap="round" /></>}
    front={<><path d="M32 40q-1-12 18-12t18 12q-18-6-36 0Z" fill="#5a3a22" /><ellipse cx="50" cy="38" rx="42" ry="9" fill="#2a2a32" /><path d="M30 38q0-20 20-20t20 20q-20-5-40 0Z" fill="#3a3a44" /><path d="M32 33q18 4 36 0" stroke="#b89b5e" strokeWidth="2.5" fill="none" /><path d="M66 30q18-16 28-6q-6 10-24 10Z" fill="#ece3cf" /><path d="M70 30q12-8 20-6" stroke="#b9ae93" strokeWidth="1" fill="none" /></>}
  />
);

export const Bartender = () => (
  <Bust
    bg="#352414"
    skin={SKIN.warm}
    cloth="#ece3cf"
    outfit={<><path d="M32 84l-4 36h44l-4-36q-8 8-18 8t-18-8Z" fill="#d9cfb8" /><path d="M36 92h28v28H36Z" fill="#f4eddc" /><path d="M39 83l11 6 11-6-6-3-5 3-5-3Z" fill="#17110c" /><path d="M20 88l-4 32M80 88l4 32" stroke="#5c1a28" strokeWidth="3" /></>}
    front={<><path d="M32 48Q29 24 50 24Q71 24 68 48Q65 36 50 34Q35 36 32 48Z" fill="#2a1d14" /><path d="M50 25v9" stroke="#8a8a92" strokeWidth="0.8" opacity="0.6" /><path d="M39 63q4-3 11-1q7-2 11 1q4-1 6-4q-4 8-17 6q-13 2-17-6q2 3 6 4Z" fill="#2a1d14" /></>}
  />
);

export const Preacher = () => (
  <Bust
    bg="#2c2c34"
    skin={SKIN.fair}
    cloth="#15151a"
    brow="#8a8a92"
    outfit={<><path d="M40 83l10 14 10-14Z" fill="#ece3cf" /><rect x="46" y="84" width="8" height="7" fill="#ece3cf" /><path d="M50 97v23" stroke="#000" strokeWidth="1.5" /></>}
    front={<><path d="M32 48q-3-12 0-18q4 8 4 16ZM68 48q3-12 0-18q-4 8-4 16Z" fill="#d6d2c4" /><path d="M36 34q14-14 28 0q-14-6-28 0Z" fill="#d6d2c4" /><g fill="none" stroke="#2a2a30" strokeWidth="1.3"><circle cx="42.5" cy="49" r="5.2" /><circle cx="57.5" cy="49" r="5.2" /><path d="M47.7 49h4.6" /></g><path d="M42 68q8 8 16 0q-8 4-16 0Z" fill="#d6d2c4" /></>}
  />
);

export const Cabbie = () => (
  <Bust
    bg="#2e3326"
    skin={SKIN.brown}
    cloth="#4a4a30"
    brow="#120c08"
    outfit={<><path d="M30 86q20 12 40 0l-2 10q-18 10-36 0Z" fill="#a98a4e" /><path d="M50 92v28" stroke="#2a2a1c" strokeWidth="2" /><g fill="#b89b5e"><circle cx="46" cy="102" r="1.6" /><circle cx="46" cy="112" r="1.6" /><circle cx="54" cy="102" r="1.6" /><circle cx="54" cy="112" r="1.6" /></g></>}
    front={<><path d="M31 40q0-20 19-20t19 20q-19-4-38 0Z" fill="#2a2a24" /><path d="M29 42q21-8 42 0l4 5q-25-6-50 0Z" fill="#14140f" /><rect x="40" y="26" width="20" height="9" rx="2" fill="#b89b5e" opacity="0.85" /><path d="M41 31h18" stroke="#2a2a24" strokeWidth="1.2" /><path d="M38 72q12 8 24 0l1 6q-13 8-26 0Z" fill="#7d6a58" /></>}
  />
);

export const Nurse = () => (
  <Bust
    bg="#3a4a4a"
    skin={SKIN.warm}
    cloth="#d9d4c4"
    lips="#a04a46"
    outfit={<><path d="M34 84q16 14 32 0l-4 10q-12 6-24 0Z" fill="#efe9d8" /><path d="M42 98h16v22H42Z" fill="#c9c4b2" /></>}
    back={<path d="M30 46q-3 22 5 32h30q8-10 5-32q-5-18-20-18t-20 18Z" fill="#6a3a22" />}
    front={<><path d="M32 42q0-10 18-10t18 10q-4-4-18-5T32 42Z" fill="#6a3a22" /><path d="M30 38q2-12 20-12t20 12l-3 3q-17-8-34 0Z" fill="#f4eddc" /><path d="M30 38q20-8 40 0v4q-20-6-40 0Z" fill="#d9d4c4" /><path d="M36 28q14-8 28 0" stroke="#bdb8a6" strokeWidth="1" fill="none" /></>}
  />
);

export const Banker = () => (
  <Bust
    bg="#33281e"
    skin={SKIN.fair}
    cloth="#262626"
    outfit={<><path d="M38 83l12 20 12-20Z" fill="#ece3cf" /><path d="M46 84l4 6 4-6Z" fill="#2a3a5a" /><path d="M50 92l-3 8 3 20 3-20Z" fill="#2a3a5a" /><path d="M28 96q14 6 22-2" stroke="#b89b5e" strokeWidth="1.3" fill="none" /><circle cx="29" cy="97" r="2.2" fill="#b89b5e" /><path d="M32 86l8 34M68 86l-8 34" stroke="#3a3a3a" strokeWidth="2" /></>}
    front={<><path d="M34 44q-2-6 0-12q4 6 3 12ZM66 44q2-6 0-12q-4 6-3 12Z" fill="#8a8a8a" /><path d="M33 36q0-18 17-18t17 18q-17-5-34 0Z" fill="#17171a" /><path d="M24 37q26-6 52 0q-2 4-26 4t-26-4Z" fill="#101012" /><path d="M32 36q18-4 36 0" stroke="#5c1a28" strokeWidth="2.4" fill="none" /><circle cx="57.5" cy="49" r="5.6" fill="none" stroke="#b89b5e" strokeWidth="1.2" /><path d="M63 50q4 14 0 20" stroke="#b89b5e" strokeWidth="0.8" fill="none" /><path d="M40 63q10-2 20 0q-10 4-20 0Z" fill="#8a8a8a" /></>}
  />
);

export const Gardener = () => (
  <Bust
    bg="#2c3a26"
    skin={SKIN.tan}
    cloth="#5a6a3a"
    outfit={<><path d="M30 86l-2 34h44l-2-34q-10 10-20 10t-20-10Z" fill="#3e4a2c" /><path d="M36 84l-2 12M64 84l2 12" stroke="#c9b27a" strokeWidth="3" /><rect x="40" y="98" width="20" height="12" fill="#2f3a22" /><path d="M38 80q12 8 24 0l-2 5q-10 6-20 0Z" fill="#b24a3a" /></>}
    front={<><path d="M8 38q0 10 42 10t42-10q-4-6-22-8q-4-14-20-14T30 30Q12 32 8 38Z" fill="#d4b872" /><path d="M30 31q20 6 40 0v5q-20 6-40 0Z" fill="#7a2c26" /><path d="M14 36q36-8 72 0M20 41q30 6 60 0" stroke="#a88a4a" strokeWidth="0.7" fill="none" /><path d="M42 66q4 3 8 2q4 1 8-2" stroke="#8a8a8a" strokeWidth="1.5" fill="none" opacity="0.8" /></>}
  />
);

export const Sailor = () => (
  <Bust
    bg="#1e3040"
    skin={SKIN.warm}
    cloth="#ece3cf"
    stubble
    outfit={<><path d="M14 98h72M12 106h76M10 114h80" stroke="#1e2c48" strokeWidth="3" /><path d="M38 83l12 16 12-16" fill="none" stroke="#1e2c48" strokeWidth="6" /><path d="M44 99l6-6 6 6-6 8Z" fill="#a82836" /></>}
    front={<><path d="M32 40q0-14 18-14t18 14q-18-6-36 0Z" fill="#f4eddc" /><rect x="30" y="38" width="40" height="5" rx="2.5" fill="#1e2c48" /><path d="M32 38q18-6 36 0" stroke="#c9c4b2" strokeWidth="1" fill="none" /><path d="M34 62q-2 14 16 16q18-2 16-16q-4 6-16 6t-16-6Z" fill="#3a2418" /><path d="M44 62q6 2 12 0" stroke="#8a463c" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M31 46q-1 6 1 10M69 46q1 6-1 10" stroke="#3a2418" strokeWidth="3" strokeLinecap="round" fill="none" /></>}
  />
);
