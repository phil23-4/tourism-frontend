import { motion } from 'framer-motion';

export default function Header({ title, subtitle, description }) {
  return (
    <div className="text-center mb-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <span className="text-yellow-500 font-medium uppercase mb-4 block">
          {subtitle}
        </span>
        <h2 className="text-4xl font-bold text-white mb-4">{title}</h2>
        <p className="text-xl text-gray-400 max-w-3xl mx-auto text-center">
          {description}
        </p>
      </motion.div>
    </div>
  );
}
