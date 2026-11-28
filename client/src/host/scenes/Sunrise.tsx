import { motion } from 'framer-motion';
import { Narration } from '../Narration';
import { Frame } from '../layers/Frame';
import { Skyline } from '../layers/Skyline';

export function Sunrise() {
  return (
    <Frame
      sky="linear-gradient(#e0a24f 0%, #8a4a2a 40%, #2a1a14 100%)"
      art={
        <>
          <motion.div
            className="absolute left-1/2 top-[40%] h-[20vw] w-[20vw] -translate-x-1/2 rounded-full bg-[#ffe3a3]"
            style={{ boxShadow: '0 0 12vw 6vw rgba(255, 210, 130, 0.5)' }}
            initial={{ y: '14vw', opacity: 0.6 }}
            animate={{ y: '-2vw', opacity: 1 }}
            transition={{ duration: 7, ease: 'easeOut' }}
          />
          <Skyline lit={0} />
        </>
      }
    >
      <div className="-translate-y-[22vh]">
        <Narration lineKey="sunrise" text="THE SUN RISES OVER BLACKWOOD..." className="tv-head" />
      </div>
    </Frame>
  );
}
