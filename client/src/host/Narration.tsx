import { AnimatePresence, motion } from 'framer-motion';

/** One large narration line at a time, fading between lines when `lineKey` changes. */
export function Narration({ text, lineKey, className = 'tv-head' }: { text: string; lineKey: string | number; className?: string }) {
  return (
    <AnimatePresence mode="wait">
      <motion.p
        key={lineKey}
        className={`${className} tv-glow max-w-[88vw] text-cream`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.9 }}
      >
        {text}
      </motion.p>
    </AnimatePresence>
  );
}
