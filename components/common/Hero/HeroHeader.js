import { ArrowRightIcon, CalendarIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function HeroHeader({ title, description, href, button, altButton, altHref, fontSize = 'normal' }) {
    const fontSizeOptions = {
        normal: 'md:text-7xl',
        large: 'md:text-8xl'
    }
    return (
        <div className="absolute left-4 flex flex-col max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-32">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="max-w-2xl lg:ml-16" // Added left margin for larger screens
            >
                <h1 className={`${fontSizeOptions[fontSize]} text-5xl  font-bold text-white mb-6 text-left`}>
                    {' '}
                    {/* Added text-left */}
                    {title}
                </h1>
                <p className="text-xl text-gray-200 mb-8 text-left">
                    {' '}
                    {/* Added text-left */}{description}
                </p>
                <div className="flex flex-wrap gap-4 justify-start">
                    {' '}
                    {/* Added justify-start */}
                    <Link href={href}>
                        <a className="group px-8 py-4 bg-yellow-300 text-black rounded-lg font-medium hover:bg-yellow-200 transition-all duration-300 flex items-center gap-2 overflow-hidden">
                            <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                                {button}
                            </span>
                            <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                        </a>
                    </Link>
                    <Link href={altHref}>
                        <a className="group px-8 py-4 border-2 border-yellow-300 text-yellow-300 rounded-lg font-medium hover:bg-yellow-200 hover:border-yellow-200 hover:text-black transition-all duration-300 flex items-center gap-2 overflow-hidden">
                            <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                                {altButton}
                            </span>
                            <CalendarIcon className="w-5 h-5 transform transition-all duration-300 group-hover:rotate-12" />
                        </a>
                    </Link>
                </div>
            </motion.div>
        </div >
    );
}
