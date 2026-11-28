import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const btn =
  'border border-gold px-8 py-4 text-center font-display text-ph-md tracking-widest text-gold transition hover:bg-gold hover:text-noir';

export function Home() {
  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-10 px-6 text-center">
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2 }}
        className="font-display text-ph-xl text-cream sm:text-tv-lg"
      >
        The Last Night
      </motion.h1>
      <p className="max-w-md text-ph-md italic text-cream/70">A game of lies, in a city that never sleeps.</p>
      <nav className="flex w-full max-w-sm flex-col gap-4">
        <Link to="/host" className={btn}>
          HOST ON THIS SCREEN
        </Link>
        <Link to="/join" className={btn}>
          JOIN ON YOUR PHONE
        </Link>
      </nav>
    </main>
  );
}
