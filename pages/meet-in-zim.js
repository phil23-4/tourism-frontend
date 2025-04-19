import { motion } from "framer-motion";
import Layout from "../components/common/Layout/layout";
import HeroCarousel from "../components/common/Hero/HeroSlider";
import SocialIcons from "../components/common/SocialIcons";
import HeroHeader from "../components/common/Hero/HeroHeader";

const slides = [
    {
        type: 'video',
        src: 'https://res.cloudinary.com/deqtri7ja/video/upload/v1744496832/Meet_In_Zim_q2sip6.mp4',
        title: "Discover Zimbabwe's Hidden Treasures",
        subtitle:
            'Plan your perfect adventure with local experts and create memories that last a lifetime.',
    },
    {
        type: 'image',
        src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner 16:9/v1745069537/banner_immage_Little_Ruckomechi_s-scaled_oiehmr.jpg',
        title: 'Experience Victoria Falls',
        subtitle: 'Witness the power of one of the world&apos;s largest waterfalls',
    },
    {
        type: 'image',
        src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner 16:9/v1744552953/hicc_1_ps8uco.webp',
        title: 'Explore Wildlife Safaris',
        subtitle:
            'Get up close with Africa&apos;s majestic wildlife in their natural habitat',
    },
    {
        type: 'image',
        src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner 16:9/v1744446813/great-zimbabwe_uhtbrd.jpg',
        title: 'Discover Ancient History',
        subtitle: 'Journey through time at the remarkable Great Zimbabwe ruins',
    },
];

export default function MeetInZim() {
    return (
        <Layout isTransparent={true}>
            <main>
                {/* Hero Section */}
                <section
                    id="hero-section"
                    className="relative h-screen flex items-center"
                >
                    <HeroCarousel slides={slides} />
                    {/* Add social media icons */}
                    <SocialIcons />
                    <HeroHeader key={'hero=header'} title={'Discover MICE Tourism'} description={'Some description'} button={'Learn More'} href={'/'} altButton={'Plan Your Event'} altHref={'/'} />
                    <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
                        <motion.div
                            animate={{ y: [0, 10, 0] }}
                            transition={{ repeat: Infinity, duration: 2.5 }}
                            className="text-white text-center"
                        >
                            <p className="text-sm font-medium mb-2">Scroll to explore</p>
                            <svg
                                className="w-6 h-6 mx-auto"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M19 14l-7 7m0 0l-7-7m7 7V3"
                                />
                            </svg>
                        </motion.div>
                    </div>
                </section>

            </main>
        </Layout>)

}