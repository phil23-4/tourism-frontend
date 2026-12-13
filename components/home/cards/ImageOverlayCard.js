import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';

export default function ImageOverlayCard({
  item,
  tag,
  index,
  font = 'default',
}) {
  const fontOptions = {
    small: 'text-xs',
    large: 'text-xl',
    default: 'text-2xl',
  };
  return (
    <motion.div
      key={item.id}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.2 }}
      className="group relative overflow-hidden rounded-2xl"
    >
      {/* Featured Tag */}
      <div className="absolute top-6 left-6 z-30">
        <div
          className="flex items-center gap-2 bg-white backdrop-blur-sm px-3 py-1.5 rounded-lg"
          role="banner"
        >
          <span className="text-xs font-medium text-black">{tag}</span>
        </div>
      </div>
      <div className="aspect-w-3 aspect-h-4">
        <Image
          src={item.image}
          alt={item.attractionName}
          fill
          style={{ objectFit: "cover" }}
          loading="lazy"
          className="transition-transform duration-300 group-hover:scale-110"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-6">
        <h3 className={`${fontOptions[font]} font-bold text-white mb-2`}>
          {item.attractionName}
        </h3>
        <p className="text-gray-200 mb-4 line-clamp-2">{item.description}</p>
        <Link href={item.href}>
          <a className="inline-flex gap-2 items-center text-white font-medium">
            Explore
            <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
          </a>
        </Link>
      </div>
    </motion.div>
  );
}
