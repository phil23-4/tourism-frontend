import { ArrowRightIcon } from '@heroicons/react/outline';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';

const investmentData = [
  {
    id: 1,
    title: 'Why Invest in Zimbabwe?',
    subtitle: 'Five Reasons to Invest',
    description:
      'Discover the unique opportunities and advantages of investing in Zimbabwe. From its rich natural resources to a growing market, learn why Zimbabwe is the next big investment destination.',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: '#',
  },
  {
    id: 2,
    title: 'Starting a Business',
    subtitle: 'How to Invest',
    description:
      'Learn about the various incentives and support mechanisms provided by the Zimbabwean government to attract foreign investment. Discover how you can benefit from these initiatives.',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: '#',
  },
  {
    id: 3,
    title: 'Explore Various Sectors',
    subtitle: 'Investment Opportunities',
    description:
      'From agriculture to tourism, find out about the diverse sectors in Zimbabwe that are ripe for investment. Explore the potential and growth opportunities available.',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: '#',
  },

  {
    id: 4,
    title: 'Success Stories',
    subtitle: 'Investors in Zimbabwe',
    description:
      'Read about successful investment stories in Zimbabwe. Learn from those who have made their mark and find out how you can replicate their success.',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
    href: '#',
  },
];
export default function Investment() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 mt-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="group relative overflow-hidden  bg-gray-900 col-span-1 rounded-bl-lg rounded-tl-lg"
        >
          <div className="lg:pt-24 pt-12 px-6 lg:px-8 ">
            <span className="text-gray-100 text-base font-bold">
              Incentives
            </span>
            <h3 className="text-gray-200 text-xl lg:text-2xl py-2">
              Special Economic Zones
            </h3>
            <p className="text-gray-100 pt-6 lg:py-8">
              Zimbabwe offers a range of incentives for foreign investors,
              including tax breaks, duty exemptions, and streamlined processes.
              The government is committed to creating a favorable business
              environment to attract investment.
            </p>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="group relative overflow-hidden col-span-2 rounded-br-lg rounded-tr-lg"
        >
          <div className="aspect-w-3 aspect-h-2">
            <Image
              src="https://res.cloudinary.com/deqtri7ja/image/upload/v1744503818/white-paper-texture-background_xhboec_reecnv.png"
              alt="Investment Opportunities"
              layout="fill"
              objectFit="cover"
              className="transition-transform duration-300 group-hover:scale-110"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        {investmentData.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.2 }}
            className="group relative overflow-hidden rounded-lg"
          >
            <div className="aspect-w-3 aspect-h-3">
              <Image
                src={item.image}
                alt={item.title}
                layout="fill"
                objectFit="cover"
                className="transition-transform duration-300 group-hover:scale-110"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 group-hover:bg-dark/90 transition">
              <span className="text-gray-100 text-sm font-bold">
                {item.subtitle}
              </span>
              <h3 className="text-gray-200 text-lg py-2">{item.title}</h3>
              <Link href={item.href}>
                <a className="inline-flex gap-2 items-center text-xs group-hover:text-sm text-white group-hover:text-green-300 font-medium">
                  More Info
                  <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                </a>
              </Link>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
