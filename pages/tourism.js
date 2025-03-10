import Link from "next/link";
import Head from "next/head";
import Image from "next/image";
import Layout from "../components/common/Layout/layout";

export default function Tourism() {
  return (
    <Layout>
      <Head>
        <title>Tourism | Visit Zimbabwe</title>
      </Head>
      {/* Heading */}

      {/* End Heading */}
      {/* Content */}
      {/* <!-- Features --> */}
      <div class="max-w-full px-4 py-10 sm:px-6 lg:px-8 lg:py-14 mx-auto">
        {/* <!-- Title --> */}
        <div class="mx-auto max-w-2xl mb-8 lg:mb-14 text-center">
          <h1 class="text-3xl leading-tight font-bold md:text-4xl md:leading-tight lg:text-5xl lg:leading-relaxed bg-clip-text bg-gradient-to-r from-red-600 to-green-700 via-yellow-500 text-gray-200/60">
            Visit{" "}
            <span className="underline underline-offset-8 decoration-yellow-100">
              Zimbabwe
            </span>{" "}
            Now
          </h1>
          <p class="mt-3 text-gray-800 dark:text-gray-200">
            Zimbabwe is open for business. Learn more{" "}
            <span className="font-semibold">
              {" "}
              <Link href="/"> here</Link>
            </span>
          </p>
        </div>
        {/* <!-- End Title --> */}

        {/* <!-- Grid --> */}
        <div class="mt-20 grid grid-cols-12 items-center gap-x-2 sm:gap-x-6 lg:gap-x-8">
          <div class="hidden md:block col-span-4 md:col-span-3">
            <Image
              class="rounded-xl"
              src="/images/tours/ZimbabweMakololo57.jpg"
              height={300}
              width={400}
              alt="Image Description"
            />
          </div>
          {/* <!-- End Col --> */}

          <div class="col-span-4 md:col-span-3">
            <Image
              class="rounded-xl"
              src="/images/tours/ZimbabweMakololo45.jpg"
              height={400}
              width={300}
              alt="Image Description"
            />
          </div>
          {/* <!-- End Col --> */}

          <div class="col-span-4 md:col-span-3">
            <Image
              class="rounded-xl"
              src="/images/tours/ZimbabweMakololo44.jpg"
              height={450}
              width={300}
              alt="Image Description"
            />
          </div>
          {/* <!-- End Col --> */}

          <div class="col-span-4 md:col-span-3">
            <Image
              class="rounded-xl grayscale"
              src="/images/tours/ZimbabweMakololo56-770x770.jpg"
              height={300}
              width={200}
              alt="Image Description"
            />
          </div>
          {/* <!-- End Col --> */}
        </div>
        {/* <!-- End Grid --> */}
      </div>
      {/* <!-- End Features --> */}
      {/* Destinations */}
      <div className="max-w-full px-4 py-10 sm:px-6 lg:py-14 mx-auto">
        <div>
          {/* Titles */}
          <div className="grid grid-cols-2 lg:grid-cols-12">
            <div className="col-span-1 lg:col-span-8">
              <h2 className="text-sm md:text-xl lg:text-2xl lg:font-semibold text-gray-200">
                {" "}
                Top Destinations
              </h2>
            </div>

            <div className="col-span-1 lg:col-span-4 text-right">
              <span className="text-xs font-medium lg:text-base  hover:text-dark/95 bg-yellow-100 hover:bg-yellow-200 p-2 md:p-4 rounded">
                <Link href="/attractions">All destinations</Link>
              </span>
            </div>
          </div>
          {/* end titles */}
          {/* Top Destinations */}
          <div className="grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-12 pt-8 lg:pt-16">
            <div className="md:col-span-1 lg:col-span-4 bg-gray-900/80">
              <div className="lg:pt-24 pt-12 px-6 lg:px-8">
                <span className="text-gray-100 text-base font-bold">
                  National Parks
                </span>
                <h3 className="text-gray-200 text-xl lg:text-2xl py-2">
                  Hwange National Park
                </h3>
                <p className="text-gray-100 pt-6 lg:py-8 whitespace-pre-line first-letter:text-5xl first-letter:font-bold first-letter:mr-2 first-letter:float-left">
                  Lorem ipsum dolor sit amet consectetur adipisicing elit. Cum
                  aspernatur ea quos totam non, nam sapiente incidunt optio
                  officiis tempora aperiam delectus eveniet, eaque debitis, a
                  repellat voluptate dolores accusantium?
                </p>
                <p className="hidden lg:block text-gray-100 indent-4 whitespace-pre-line">
                  Lorem ipsum dolor sit amet consectetur adipisicing elit. Cum
                  aspernatur ea quos totam non, nam sapiente incidunt optio
                  officiis tempora aperiam delectus eveniet, eaque debitis, a
                  repellat voluptate dolores accusantium?
                </p>
                <div className="flex py-8 lg:py-16">
                  <span className="lg:basis-32 text-center text-xs font-medium lg:text-base  hover:text-dark/95 bg-yellow-100 hover:bg-yellow-200 p-4 rounded">
                    <Link href="/">Explore</Link>
                  </span>
                </div>
              </div>
            </div>
            <div className=" md:col-span-1 lg:col-span-8">
              <div>
                <Image
                  className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                  src="/images/tours/ZimbabweHwange030.jpg"
                  height={600}
                  width={1060}
                  priority={true}
                  alt="Image Description"
                />
                <div className="grid grid-cols-2">
                  <Image
                    className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                    src="/images/tours/Hwange.jpg"
                    height={250}
                    width={400}
                    alt="Image Description"
                  />
                  <Image
                    className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                    src="/images/tours/ZimbabweMatobo05.jpg"
                    height={250}
                    width={400}
                    alt="Image Description"
                  />
                </div>
              </div>
            </div>
          </div>
          {/* Other top destinations grid */}
          <div className="grid grid-cols-1 md:grid-cols-3  lg:grid-cols-4 gap-0">
            <Link href="/">
              <div className="col-span-1 cursor-pointer">
                <div className="py-6 px-6 lg:px-8 bg-gray-900">
                  <span className="text-gray-100 text-sm font-bold">
                    National Parks
                  </span>
                  <h3 className="text-gray-200 text-base lg:text-xl py-2">
                    Makololo Park
                  </h3>
                </div>
                <Image
                  className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                  src="/images/tours/ZimbabweMakololo57.jpg"
                  height={300}
                  width={400}
                  alt="Image Description"
                />
              </div>
            </Link>

            <div className="col-span-1">
              <div className="py-6 px-6 lg:px-8 bg-gray-900/80">
                <span className="text-gray-100 text-sm font-bold">Lakes</span>
                <h3 className="text-gray-200 text-base lg:text-xl py-2">
                  Lake Kariba
                </h3>
              </div>
              <Image
                className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                src="/images/tours/Lake-Kariba.jpg"
                height={300}
                width={400}
                alt="Image Description"
              />
            </div>
            <div className="col-span-1">
              <div className="py-6 px-6 lg:px-8 bg-gray-900">
                <span className="text-gray-100 text-sm font-bold">
                  Historical Sites
                </span>
                <h3 className="text-gray-200 text-base lg:text-xl py-2">
                  Great Zimbabwe
                </h3>
              </div>
              <Image
                className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                src="/images/tours/Great-Zimbabwe.jpg"
                height={300}
                width={400}
                alt="Image Description"
              />
            </div>
            <div className="col-span-1">
              <div className="py-6 px-6 lg:px-8 bg-gray-900/80">
                <span className="text-gray-100 text-sm font-bold">
                  Caves & Waterfalls
                </span>
                <h3 className="text-gray-200 text-base lg:text-xl py-2">
                  Chinhoyi Caves
                </h3>
              </div>
              <Image
                className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                src="/images/tours/Chinhoyi-Caves-Zimbabwe-007.jpg"
                height={300}
                width={400}
                alt="Image Description"
              />
            </div>
          </div>
          {/* End Other top destinations grid */}

          {/* End top destinations */}
        </div>
        {/* <!-- Highlights Title --> */}
        <div class="mx-auto max-w-2xl mb-8 text-center">
          <h1 class="text-3xl pt-12 lg:pt-24 leading-tight font-bold md:text-4xl md:leading-tight lg:text-5xl lg:leading-relaxed bg-clip-text bg-gradient-to-r from-red-600 to-green-700 via-yellow-500 text-gray-200/60 underline underline-offset-8 decoration-yellow-100">
            Highlights
          </h1>
          <p class="mt-3 text-gray-800 dark:text-gray-200">
            Zimbabwe is open for business. Learn more{" "}
            <span className="font-semibold">
              {" "}
              <Link href="/"> here</Link>
            </span>
          </p>
        </div>
        {/* <!-- End Highlights Title --> */}
        <div className=" lg:py-14 mx-auto">
          {/* Top Highlights */}
          <div className="grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-12 pt-8">
            <div className=" md:col-span-1 lg:col-span-7">
              <div>
                <div className="grid grid-cols-3">
                  <div className="col-span-2">
                    <Image
                      className="w-full h-full object-cover lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                      src="/images/tours/SkyLine.jpg"
                      height={700}
                      width={1060}
                      priority={true}
                      alt="Image Description"
                    />
                  </div>
                  <div className="col-span-1">
                    <Image
                      className="w-full h-full object-cover lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                      src="/images/tours/Bungee-Jump-Vic-Falls-2.jpg"
                      height={690}
                      width={1060}
                      priority={true}
                      alt="Image Description"
                    />
                    <Image
                      className="w-full h-full object-cover lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                      src="/images/tours/Zipline-Zim.jpg"
                      height={690}
                      width={1060}
                      priority={true}
                      alt="Image Description"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2">
                  <Image
                    className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                    src="/images/tours/Bike-Tour-Victoria-Falls.jpg"
                    height={300}
                    width={400}
                    alt="Image Description"
                  />
                  <Image
                    className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                    src="/images/tours/mountain-climbing.jpg"
                    height={300}
                    width={400}
                    alt="Image Description"
                  />
                </div>
              </div>
            </div>
            <div className="md:col-span-1 lg:col-span-5 bg-gray-900/80">
              <div className="lg:pt-22 pt-12 px-6 lg:px-8">
                <span className="text-gray-100 text-sm lg:text-base font-bold">
                  Highlights
                </span>

                <h3 className="text-gray-200 text-sm md:text-base lg:text-2xl py-2">
                  Sports & Adventure
                </h3>
                <p className="text-gray-100 pt-6 lg:py-8 text-xs md:text-sm lg:text-base whitespace-pre-line first-letter:text-5xl first-letter:font-bold first-letter:mr-2 first-letter:float-left">
                  Lorem ipsum dolor sit amet consectetur adipisicing elit. Cum
                  aspernatur ea quos totam non, nam sapiente incidunt optio
                  officiis tempora aperiam delectus eveniet, eaque debitis, a
                  repellat voluptate dolores accusantium?
                </p>
                <p className="hidden lg:block text-gray-100 indent-4 whitespace-pre-line">
                  Lorem ipsum dolor sit amet consectetur adipisicing elit. Cum
                  aspernatur ea quos totam non, nam sapiente incidunt optio
                  officiis tempora aperiam delectus eveniet, eaque debitis, a
                  repellat voluptate dolores accusantium?
                </p>
                <div className="flex py-8 lg:py-16">
                  <span className="lg:basis-32 text-center text-xs font-medium lg:text-base  hover:text-dark/95 bg-yellow-100 hover:bg-yellow-200 p-4 rounded">
                    <Link href="/">Know More</Link>
                  </span>
                </div>
              </div>
            </div>
          </div>
          {/* Other top destinations grid */}
          <div className="grid grid-cols-2 md:grid-cols-2  lg:grid-cols-4 gap-0">
            <Link href="/">
              <div className="col-span-1 cursor-pointer">
                <div className="py-6 px-6 lg:px-8 bg-gray-900">
                  <span className="text-gray-100 text-xs md:text-sm font-bold">
                    Culture & Heritage
                  </span>
                  <h3 className="text-gray-200 text-sm md:text-base lg:text-xl py-2">
                    Drum Show
                  </h3>
                </div>
                <Image
                  className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                  src="/images/tours/The-Boma-Dinner-Drum-Show-dancers.jpg"
                  height={300}
                  width={400}
                  alt="Image Description"
                />
              </div>
            </Link>

            <div className="col-span-1">
              <div className="py-6 px-6 lg:px-8 bg-gray-900/80">
                <span className="text-gray-100 text-xs md:text-sm font-bold">
                  Sports & Adventure
                </span>
                <h3 className="text-gray-200 text-sm md:text-base lg:text-xl py-2">
                  Sky Line Walk
                </h3>
              </div>
              <Image
                className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                src="/images/tours/SkyWalk-Zimbabwe.jpg"
                height={300}
                width={400}
                alt="Image Description"
              />
            </div>
            <div className="col-span-2">
              <div className="py-6 px-6 lg:px-8 bg-gray-900">
                <span className="text-gray-100 text-xs md:text-sm font-bold">
                  Itineraries
                </span>
                <h3 className="text-gray-200 text-sm md:text-base lg:text-xl py-2">
                  Explore Itineraries
                </h3>
              </div>
              <Image
                className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                src="/images/tours/Nottingham-Estate-2.jpg"
                height={263}
                width={700}
                alt="Image Description"
              />
            </div>
          </div>
          {/* End Other top destinations grid */}

          {/* End top destinations */}
        </div>
        <div class="text-[10rem] uppercase font-extrabold">
          <h1 className="bg-clip-text text-transparent bg-hero-bg">
            Visit Zimbabwe Now
          </h1>
        </div>
      </div>
      {/* End destinations */}
      {/* End content */}
    </Layout>
  );
}
