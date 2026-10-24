import { Compass } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', bounce: 0.4 }}
        className="font-display text-[120px] leading-none font-bold text-gradient sm:text-[160px]"
      >
        404
      </motion.div>
      <motion.div initial={{ rotate: -30, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
        <Compass className="mt-2 size-8 text-subtle" />
      </motion.div>
      <h1 className="mt-4 font-display text-xl font-semibold">Sahifa topilmadi</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">Siz qidirayotgan sahifa ko'chirilgan yoki umuman mavjud emas.</p>
      <Link to="/" className="mt-6">
        <Button>Bosh sahifaga</Button>
      </Link>
    </div>
  );
}
