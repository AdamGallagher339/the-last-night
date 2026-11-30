import { Bust, SKIN } from './Bust';

/** Each portrait is a small, original drawing: a distinct hat or hairstyle, outfit and silhouette. */

export const Flapper = () => (
  <Bust
    bg="#4a2a34"
    skin={SKIN.fair}
    cloth="#2c2a33"
    lips="#a82836"
    outfit={<><path d="M30 88q20 24 40 0" stroke="#efe6d2" strokeWidth="2.4" fill="none" strokeDasharray="0.1 3.6" strokeLinecap="round" /><path d="M26 86q24 18 48 0v6q-24 16-48 0Z" fill="#b89b5e" opacity="0.5" /></>}
    back={<path d="M28 44q-4 24 6 30l16-6 16 6q10-6 6-30q-6-22-22-22t-22 22Z" fill="#17110c" />}
    front={<><path d="M29 50q0-22 21-22t21 22q-6-14-21-14T29 50Z" fill="#17110c" /><path d="M25 46q2-24 25-24t25 24q-4-7-8-8l-34 0q-4 1-8 8Z" fill="#6b2233" /><rect x="27" y="38" width="46" height="4" fill="#b89b5e" /><path d="M33 56q-5 6-3 14M67 56q5 6 3 14" stroke="#17110c" strokeWidth="5" strokeLinecap="round" fill="none" /></>}
  />
);

export const Newsboy = () => (
  <Bust
    bg="#3f3a2c"
    skin={SKIN.warm}
    cloth="#5a4a36"
    outfit={<><path d="M36 83l14 22 14-22v-3H36Z" fill="#efe6d2" /><path d="M28 84l10 36M72 84L62 120" stroke="#2a1d14" strokeWidth="5" /></>}
    front={<><g fill="#a0663c" opacity="0.7"><circle cx="39" cy="56" r="0.9" /><circle cx="43" cy="58" r="0.9" /><circle cx="57" cy="58" r="0.9" /><circle cx="61" cy="56" r="0.9" /></g><path d="M32 40q0-18 18-18t18 18q-18-6-36 0Z" fill="#6a5a44" /><path d="M31 41q19-8 38 0l6 3q-25-4-50 0Z" fill="#3a2e22" /><path d="M32 40q18-5 36 0" stroke="#2a1d14" strokeWidth="1" fill="none" /><circle cx="50" cy="24" r="2" fill="#3a2e22" /><path d="M31 46q-2 4 0 8M69 46q2 4 0 8" stroke="#8a4a1c" strokeWidth="3" strokeLinecap="round" fill="none" /></>}
  />
);

export const Bootlegger = () => (
  <Bust
    bg="#2f3a3a"
    skin={SKIN.tan}
    cloth="#3a3a42"
    brow="#1a120c"
    outfit={<><path d="M38 83l12 28 12-28Z" fill="#ece3cf" /><path d="M50 90l-4 7 4 14 4-14Z" fill="#5c1a28" /><path d="M16 96L30 120M84 96L70 120M36 84l-12 36M64 84l12 36" stroke="#8a8a92" strokeWidth="1" opacity="0.7" /><path d="M20 90l16-8 8 16-14 22Z M80 90l-16-8-8 16 14 22Z" fill="#2a2a32" /></>}
    front={<><path d="M43 64q7-4 14 0q-7 3-14 0Z" fill="#17110c" /><path d="M12 38q0 8 38 8t38-8q-4-2-14-4q-2-16-24-16T26 34q-10 2-14 4Z" fill="#6f6f78" /><path d="M26 34q24 6 48 0v5q-24 6-48 0Z" fill="#17110c" /><path d="M12 38q38 12 76 0" stroke="#17110c" strokeWidth="1.5" fill="none" /><path d="M58 63l8 3" stroke="#c9b27a" strokeWidth="1.5" strokeLinecap="round" /></>}
  />
);

export const Singer = () => (
  <Bust
    bg="#2a2038"
    skin={SKIN.brown}
    cloth="#6a1f33"
    lips="#c0283a"
    brow="#120c08"
    outfit={<><path d="M30 86q20 16 40 0q8 6 10 18l-30 4l-30-4q2-12 10-18Z" fill="#8a2a42" /><path d="M32 88q18 12 36 0" stroke="#b89b5e" strokeWidth="1.5" fill="none" /></>}
    front={<><path d="M32 46q-2-20 18-20t18 20q-8-10-18-10T32 46Z" fill="#120c08" /><path d="M32 40q18-8 36 0M33 34q17-9 34 0" stroke="#2c2018" strokeWidth="1.5" fill="none" /><rect x="30" y="31" width="40" height="3.5" fill="#b89b5e" /><path d="M52 31q4-16 8-12q-3 4-4 12Z" fill="#ece3cf" /><circle cx="31" cy="62" r="2.2" fill="#b89b5e" /><path d="M31 64v8M69 64v8" stroke="#b89b5e" strokeWidth="1" /><circle cx="69" cy="62" r="2.2" fill="#b89b5e" /><circle cx="31" cy="73" r="2" fill="#ece3cf" /><circle cx="69" cy="73" r="2" fill="#ece3cf" /></>}
  />
);

export const Patrolman = () => (
  <Bust
    bg="#1f2a3a"
    skin={SKIN.fair}
    cloth="#1f2c48"
    outfit={<><path d="M42 83l8 10 8-10Z" fill="#ece3cf" /><path d="M50 93v27" stroke="#0e1626" strokeWidth="1.5" /><g fill="#b89b5e"><circle cx="44" cy="100" r="1.8" /><circle cx="44" cy="110" r="1.8" /><circle cx="56" cy="100" r="1.8" /><circle cx="56" cy="110" r="1.8" /></g><path d="M66 90l6 5-6 5Z" fill="#b89b5e" /></>}
    front={<><path d="M42 64q8-5 16 0q-8 5-16 0Z" fill="#3a2418" /><path d="M31 38q0-26 19-30q19 4 19 30q-19-6-38 0Z" fill="#1a2438" /><path d="M29 38q21-6 42 0l2 4q-23-6-46 0Z" fill="#0e1626" /><path d="M45 28l5-7 5 7-5 6Z" fill="#b89b5e" /><circle cx="50" cy="9" r="2" fill="#b89b5e" /></>}
  />
);

export const Docker = () => (
  <Bust
    bg="#3a3328"
    skin={SKIN.tan}
    cloth="#6c6558"
    stubble
    outfit={<><path d="M34 83l16 14 16-14Z" fill="#d9cfb8" /><path d="M30 83l-4 37M70 83l4 37" stroke="#3a2418" strokeWidth="6" /><rect x="28" y="106" width="44" height="14" fill="#6c6558" opacity="0.6" /></>}
    front={<><path d="M32 40q0-16 18-16t18 16q-18-6-36 0Z" fill="#2c3a4a" /><rect x="31" y="38" width="38" height="6" rx="3" fill="#1e2a38" /><path d="M31 46q-1 5 1 10M69 46q1 5-1 10" stroke="#2a1d14" strokeWidth="3" strokeLinecap="round" fill="none" /><path d="M44 66q6 2 12 0" stroke="#17110c" strokeWidth="1" opacity="0.5" fill="none" /></>}
  />
);
