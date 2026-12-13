/* eslint-disable @next/next/no-img-element -- remote/arbitrary image sources; next/image needs allow-listed domains and known dimensions */
import { motion } from "framer-motion";
import Layout from "../components/common/Layout/layout";
import Seo from "../components/common/Seo";
import HeroCarousel from "../components/common/Hero/HeroSlider";
import SocialIcons from "../components/common/SocialIcons";
import HeroHeader from "../components/common/Hero/HeroHeader";
import Image from "next/image";
import Information from "../components/tours/InformationCard";
import Link from "next/link";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import ImageOverlayCard from "../components/home/cards/ImageOverlayCard";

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
        src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner%2016:9/v1745069537/banner_immage_Little_Ruckomechi_s-scaled_oiehmr.jpg',
        title: 'Experience Victoria Falls',
        subtitle: 'Witness the power of one of the world&apos;s largest waterfalls',
    },
    {
        type: 'image',
        src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner%2016:9/v1744552953/hicc_1_ps8uco.webp',
        title: 'Explore Wildlife Safaris',
        subtitle:
            'Get up close with Africa&apos;s majestic wildlife in their natural habitat',
    },
    {
        type: 'image',
        src: 'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner%2016:9/v1744446813/great-zimbabwe_uhtbrd.jpg',
        title: 'Discover Ancient History',
        subtitle: 'Journey through time at the remarkable Great Zimbabwe ruins',
    },
];
const headerData = {
    title: 'Meet in Zimbabwe',
    description: 'Your Ideal Meeting Place',
    button: 'Learn More',
    href: '#about-section',
    altButton: 'Plan Your Event',
    altHref: '#'
}
const servicesData = [
    {
        name: 'Bid Assistance ',
        description: 'We provide bidding assistance, for associations that want to bid for international conferences'
    },
    {
        name: 'Destination Promotion',
        description: 'One of our key mandate is to promote Zimbabwe as a MICE destination'
    },
    {
        name: 'Conference Planning',
        description: 'The division lobbies local chapter members to submit bids for MICE activities. The division spearheads the submission of bids for the conferences in which ZTA is an associate member'
    },
    {
        name: 'Destinantion Expertise',
        description: 'For MICE planners with little knowledge about destination Zimbabwe ZNCB provides: Planners’ guide Expertise on local tourism products and services. Facilitation of educational/site visits'
    },
    {
        name: 'Incentive Travel',
        description: 'Promote Zimbabwe as an Incentive travel destination'
    },
    {
        name: 'Event Servicing',
        description: 'The Division also offers a number of value added services on-site to complement an event.'
    },
]

const conferenceVenues = [
    {
        id: 1,
        attractionName: 'Victoria Falls Rainbow Hotel',
        description: 'Centrally located in the resort town of Victoria Falls.',
        image:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745940585/Victoria-Falls-Rainbow-Hotel-835x467_yl0elo.jpg',
        href: '#',
    },
    {
        id: 2,
        attractionName: 'Harare International Conference Centre',
        description: 'An international convention centre with unequalled conferencing capacity and is the venue of choice in Zimbabwe and Southern Africa.',
        image:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745943748/GOL1441-scaled_pwpmbp.jpg',
        href: '#',
    },
    {
        id: 3,
        attractionName: 'Manna Resorts',
        description: 'A reputable conference venue with accommodation, Teambuilding and sporting facilities as well as wildlife. ',
        image:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745944142/Manna-Resorts-835x467_pitluh.jpg',
        href: '#',
    },

];
const exhibitionVenues = [
    {
        id: 1,
        attractionName: 'Harare Exhibition Park',
        description: 'Centrally located in the resort town of Victoria Falls.',
        image:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745947696/showandexh-1024x501_rivldi.png',
        href: '#',
    },
    {
        id: 2,
        attractionName: ' Zimbabwe International Exhibition (ZIEC) Centre',
        description: 'The venue offers an extensive exhibition centre which encompasses a 17-hectare site situated close to the city&apos;s central business district.',
        image:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745945830/1024-about_a5pcgk.jpg',
        href: '#',
    },
    {
        id: 3,
        attractionName: 'Sango Conference Centre',
        description: 'Sango Conference Centre is a turnkey exhibition facility offering close to 180 sqm exhibition space which can comfortably house B2B exhibitions and desk shows',
        image:
            'https://res.cloudinary.com/deqtri7ja/image/upload/v1745947389/cresta_lodge-835x467_bqkrlj.jpg',
        href: '#',
    },

];

export default function MeetInZim() {
    return (
        <Layout isTransparent={true}>
            <Seo
                title="Meet in Zimbabwe"
                description="Plan business events, conferences and incentive trips in Zimbabwe — venues, access and support for meeting planners."
            />
            <main>
                {/* Hero Section */}
                <section
                    id="hero-section"
                    className="relative h-screen flex items-center"
                >
                    <HeroCarousel slides={slides} />
                    {/* Add social media icons */}
                    <SocialIcons />
                    <HeroHeader key={'hero=header'} title={headerData.title} fontSize="large" description={headerData.description} button={headerData.button} href={headerData.href} altButton={headerData.altButton} altHref={headerData.altHref} />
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
                <section id="about-section" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <motion.div

                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        className="text-white">
                        <h2 className="text-gray-100 text-center text-4xl py-12 font-bold tracking-wide">Discover MICE Tourism</h2>
                        <div className="mt-8 max-w-7xl">

                            {/* Features */}
                            <div className="max-w-[85rem] px-4 py-10 sm:px-6 lg:px-8 lg:py-14 mx-auto">
                                {/* Grid */}
                                <div className="lg:grid lg:grid-cols-12 lg:gap-16  lg:items-center">


                                    <div className="mt-5 sm:mt-10 lg:mt-0 lg:col-span-5">
                                        <div className="space-y-6 sm:space-y-8">
                                            {/* Title */}
                                            <div className="space-y-2 md:space-y-4">
                                                <h2 className="font-bold text-3xl lg:text-4xl text-gray-100">
                                                    What We Do
                                                </h2>
                                                <p className="text-gray-300">
                                                    The ZNCB&apos;s core business is to promote Zimbabwe as a business <span className="font-bold text-yellow-400">(MICE) tourism destination of choice</span> in Africa. The ZNCB will ensure that business events held in Zimbabwe are run smoothly in the right environment with a competent and professional staff complement ready to take care of the market needs.                                                </p>
                                            </div>
                                            {/* End Title */}


                                        </div>
                                    </div>
                                    {/* End Col */}
                                    <div className="lg:col-span-7">
                                        {/* Grid */}
                                        <div className="grid grid-cols-12 gap-2 sm:gap-6 items-center lg:-translate-x-10">
                                            <div className="col-span-4">
                                                <img className="rounded-xl" src="https://res.cloudinary.com/deqtri7ja/image/upload/v1745322515/Meet-Zim-1-300x212_lxg7xx.png" alt="Features Image" />
                                            </div>
                                            {/* End Col */}

                                            <div className="col-span-3">
                                                <img className="rounded-xl" src="https://res.cloudinary.com/deqtri7ja/image/upload/v1745324494/zitf-2025-logo-and-theme_juphyx.png" alt="Features Image" />
                                            </div>
                                            {/* End Col */}

                                            <div className="col-span-5">
                                                <img className="rounded-xl" src="https://res.cloudinary.com/deqtri7ja/image/upload/v1745323974/Website-Banner-1600-x-700-px-25_apv7ia_shfsgw.jpg" alt="Features Image" />
                                            </div>
                                            {/* End Col */}
                                        </div>
                                        {/* End Grid */}
                                    </div>
                                    {/* End Col */}
                                </div>
                                {/* End Grid */}

                            </div>
                            {/* End Features */}
                            {/* Features */}
                            <div className="max-w-[85rem] px-4 sm:px-6 lg:px-8  mx-auto">
                                {/* Grid */}
                                <div className="mt-5 lg:mt-8 grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8">
                                    <div className="col-span-1 mt-20">
                                        <h2 className="font-bold text-2xl md:text-4xl text-gray-800 dark:text-gray-200">
                                            What We Offer
                                        </h2>
                                        <p className="mt-2 md:mt-4 mb-4 text-gray-500 dark:text-gray-400">
                                            Besides working with start-up enterprises as a partner for digitalization, we have built enterprise products for common pain points that we have encountered in various products and projects.
                                        </p>
                                    </div>
                                    {/* End Col */}

                                    <div className="col-span-1 lg:col-span-2">
                                        <div className="grid sm:grid-cols-4 gap-4 lg:gap-2">
                                            <>
                                                {/* Icon Block */}

                                                <div className="group col-span-2 lg:col-span-1  p-4 bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
                                                >
                                                    <div className="grow">
                                                        <h3 className="group-hover:text-yellow-600 font-semibold text-gray-800 dark:group-hover:text-gray-400 dark:text-gray-200">
                                                            {servicesData[0].name}
                                                        </h3>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                                            {servicesData[0].description}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="group col-span-2 lg:col-span-1 p-4 bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
                                                >
                                                    <div className="grow">
                                                        <h3 className="group-hover:text-yellow-600 font-semibold text-gray-800 dark:group-hover:text-gray-400 dark:text-gray-200">
                                                            {servicesData[1].name}
                                                        </h3>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                                            {servicesData[1].description}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="group  col-span-2 lg:col-span-1 p-4 bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
                                                >
                                                    <div className="grow">
                                                        <h3 className="group-hover:text-yellow-600 font-semibold text-gray-800 dark:group-hover:text-gray-400 dark:text-gray-200">
                                                            {servicesData[4].name}
                                                        </h3>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                                            {servicesData[4].description}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="group col-span-2 lg:col-span-1 p-4 bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
                                                >
                                                    <div className="grow">
                                                        <h3 className="group-hover:text-yellow-600 font-semibold text-gray-800 dark:group-hover:text-gray-400 dark:text-gray-200">
                                                            {servicesData[5].name}
                                                        </h3>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                                            {servicesData[5].description}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="group col-span-2  p-4 bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
                                                >
                                                    <div className="grow">
                                                        <h3 className="group-hover:text-yellow-600 font-semibold text-gray-800 dark:group-hover:text-gray-400 dark:text-gray-200">
                                                            {servicesData[2].name}
                                                        </h3>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                                            {servicesData[2].description}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="group flex col-span-2  p-4 bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
                                                >
                                                    <div className="grow">
                                                        <h3 className="group-hover:text-yellow-600 font-semibold text-gray-800 dark:group-hover:text-gray-400 dark:text-gray-200">
                                                            {servicesData[3].name}
                                                        </h3>
                                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                                            {servicesData[3].description}
                                                        </p>
                                                    </div>
                                                </div>



                                                {/* End Icon Block */}
                                            </>
                                        </div>
                                    </div>
                                    {/* End Col */}
                                </div>
                                {/* End Grid */}

                            </div>
                            {/* End Features */}
                            <div className="max-w-[85rem] px-4 py-10 sm:px-6 lg:px-8 lg:py-14 mx-auto">
                                {/* Grid */}
                                <div className="lg:grid lg:grid-cols-12 lg:gap-16  lg:items-center">


                                    <div className="mt-5 sm:mt-10 lg:mt-0 lg:col-span-5">
                                        <div className="space-y-6 sm:space-y-8">
                                            {/* Title */}
                                            <div className="space-y-2 md:space-y-4">
                                                <h2 className="font-bold text-3xl lg:text-4xl text-gray-100">
                                                    Venues
                                                </h2>
                                                <p className="text-gray-300">
                                                    Zimabwe offers a diverse range of venues for <span className="font-bold"> Meetings, Incentives, Conferences, and Exhibitions (MICE) tourism</span>. From modern conference centers in bustling cities like Harare and Bulawayo to stunning resorts such as Victoria Falls, the country is equipped to host events of all sizes.  </p>
                                            </div>
                                            {/* End Title */}


                                        </div>
                                    </div>
                                    {/* End Col */}
                                    <div className="lg:col-span-7">
                                        {/* Grid */}
                                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-6 items-center lg:-translate-x-10">
                                            <div className="col-span-2">
                                                <img className="rounded-xl" src="https://res.cloudinary.com/deqtri7ja/image/upload/v1745322515/Meet-Zim-1-300x212_lxg7xx.png" alt="Features Image" />
                                            </div>
                                            {/* End Col */}
                                            <div className="col-span-1">
                                                <div className="flex flex-col gap-4">
                                                    <img className="rounded-xl" src="https://res.cloudinary.com/deqtri7ja/image/upload/v1745324827/Conference-Centre-for-UNWTO-General-Assembly-2_waywu2.jpg" alt="Features Image" />
                                                    <img className="rounded-xl" src="https://res.cloudinary.com/deqtri7ja/image/upload/v1745324904/harare-international_mgjcvb.jpg" alt="Features Image" />
                                                </div>
                                            </div> <div className="col-span-1">
                                                <div className="flex flex-col gap-4">
                                                    <img className="rounded-xl" src="https://res.cloudinary.com/deqtri7ja/image/upload/v1745324827/Conference-Centre-for-UNWTO-General-Assembly-2_waywu2.jpg" alt="Features Image" />
                                                    <img className="rounded-xl" src="https://res.cloudinary.com/deqtri7ja/image/upload/v1745324904/harare-international_mgjcvb.jpg" alt="Features Image" />
                                                </div>
                                            </div>

                                        </div>
                                        {/* End Grid */}
                                    </div>
                                    {/* End Col */}
                                </div>
                                {/* End Grid */}

                                <div className="flex justify-between items-center">
                                    <p className="text-gray-200 tracking-wide mt-12 text-lg lg:text-xl font-bold">
                                        Conference Venues
                                    </p>
                                    <Link href="/#">
                                        <a className="group px-8 py-4 mt-12  text-white text-sm hover:text-yellow-300 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 overflow-hidden">
                                            <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                                                Explore Venues
                                            </span>
                                            <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                                        </a>
                                    </Link>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
                                    {conferenceVenues.map((venue, index) => (
                                        <ImageOverlayCard
                                            key={venue.id || index}
                                            item={venue}
                                            index={index}
                                            font="large"
                                            tag={'Featured'}
                                        />
                                    ))}
                                </div>
                                <div className="flex justify-between items-center">
                                    <p className="text-gray-200 tracking-wide mt-12 text-lg lg:text-xl font-bold">
                                        Exhibition Venues
                                    </p>
                                    <Link href="/#">
                                        <a className="group px-8 py-4 mt-12  text-white text-sm hover:text-yellow-300 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 overflow-hidden">
                                            <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                                                Explore Venues
                                            </span>
                                            <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                                        </a>
                                    </Link>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
                                    {exhibitionVenues.map((exhibition, index) => (
                                        <ImageOverlayCard
                                            key={exhibition.id || index}
                                            item={exhibition}
                                            index={index}
                                            font="large"
                                            tag={'Featured'}

                                        />
                                    ))}

                                </div>
                            </div>
                        </div>
                    </motion.div>

                </section>

            </main>
        </Layout>)

}