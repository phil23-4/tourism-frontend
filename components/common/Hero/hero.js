import Image from 'next/image';
import React, { useState } from 'react';
import bg from '../../../public/images/animals@2x.png';
const Hero = () => {
  return (
    <section className="relative py-12 overflow-hidden sm:pb-16 lg:pb-20 xl:pb-24">
      {/* Background Video/Image */}
      <div className="absolute inset-0 opacity-30">
        <Image
          src="/images/rock_painting.jpg"
          alt="Zimbabwe landscape"
          layout="fill"
          objectFit="cover"
          quality={100}
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-gray-900/80 via-gray-900/60 to-gray-900/80" />
      </div>
      <div className="px-4 mx-auto relative mt-16 sm:mt-20 sm:px-6 lg:px-8 max-w-7xl">
        <div className="grid items-center grid-cols-1 gap-y-12 lg:grid-cols-2 gap-x-16">
          <div>
            <h1 className="text-4xl font-normal text-gray-100 sm:text-5xl lg:text-6xl xl:text-7xl">
              Discover Zimbabwe
            </h1>
            <p className="mt-4 text-lg font-normal text-gray-400 sm:mt-8">
              A World of Wonders! The epitome of african beauty and perfect
              destination for an unforgettable trip!
            </p>

            <form
              action="#"
              method="POST"
              className="relative mt-8 rounded-full sm:mt-12"
            >
              <div className="relative">
                <div className="absolute rounded-full -inset-px bg-gradient-to-r from-yellow-300 to-yellow-800"></div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-6">
                    <svg
                      className="w-5 h-5 text-gray-500"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                  <input
                    type="email"
                    name=""
                    id=""
                    placeholder="Try Victoria Falls, Mana Pools etc."
                    className="block w-full py-4 pr-6 text-white placeholder-gray-500 bg-gray-900 border border-transparent rounded-full pl-14 sm:py-5 focus:border-transparent focus:ring-0"
                  />
                </div>
              </div>
              <div className="sm:absolute flex sm:right-1.5 sm:inset-y-1.5 mt-4 sm:mt-0">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center w-full px-5 py-5 text-sm font-semibold tracking-widest text-black uppercase transition-all duration-200 bg-white/90 rounded-full sm:w-auto sm:py-3 hover:opacity-90"
                >
                  Find A Trip
                </button>
              </div>
            </form>

            <div className="mt-8 sm:mt-12">
              <p className="text-lg font-normal text-white ">
                Trusted by 2M+ visitors
              </p>

              <div className="flex items-center mt-3">
                <div className="flex">
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10.8586 4.71248C11.2178 3.60691 12.7819 3.60691 13.1412 4.71248L14.4246 8.66264C14.5853 9.15706 15.046 9.49182 15.5659 9.49182H19.7193C20.8818 9.49182 21.3651 10.9794 20.4247 11.6626L17.0645 14.104C16.6439 14.4095 16.4679 14.9512 16.6286 15.4456L17.912 19.3958C18.2713 20.5013 17.0059 21.4207 16.0654 20.7374L12.7052 18.2961C12.2846 17.9905 11.7151 17.9905 11.2945 18.2961L7.93434 20.7374C6.99388 21.4207 5.72851 20.5013 6.08773 19.3958L7.37121 15.4456C7.53186 14.9512 7.35587 14.4095 6.93529 14.104L3.57508 11.6626C2.63463 10.9794 3.11796 9.49182 4.28043 9.49182H8.43387C8.95374 9.49182 9.41448 9.15706 9.57513 8.66264L10.8586 4.71248Z"
                      fill="url(#b)"
                    />
                    <defs>
                      <linearGradient
                        id="b"
                        x1="3.07813"
                        y1="3.8833"
                        x2="23.0483"
                        y2="6.90161"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor="#f9a825" />
                        <stop offset="100%" stopColor="#fff59d" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10.8586 4.71248C11.2178 3.60691 12.7819 3.60691 13.1412 4.71248L14.4246 8.66264C14.5853 9.15706 15.046 9.49182 15.5659 9.49182H19.7193C20.8818 9.49182 21.3651 10.9794 20.4247 11.6626L17.0645 14.104C16.6439 14.4095 16.4679 14.9512 16.6286 15.4456L17.912 19.3958C18.2713 20.5013 17.0059 21.4207 16.0654 20.7374L12.7052 18.2961C12.2846 17.9905 11.7151 17.9905 11.2945 18.2961L7.93434 20.7374C6.99388 21.4207 5.72851 20.5013 6.08773 19.3958L7.37121 15.4456C7.53186 14.9512 7.35587 14.4095 6.93529 14.104L3.57508 11.6626C2.63463 10.9794 3.11796 9.49182 4.28043 9.49182H8.43387C8.95374 9.49182 9.41448 9.15706 9.57513 8.66264L10.8586 4.71248Z"
                      fill="url(#b)"
                    />
                    <defs>
                      <linearGradient
                        id="b"
                        x1="3.07813"
                        y1="3.8833"
                        x2="23.0483"
                        y2="6.90161"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor="#f9a825" />
                        <stop offset="100%" stopColor="#fff59d" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10.8586 4.71248C11.2178 3.60691 12.7819 3.60691 13.1412 4.71248L14.4246 8.66264C14.5853 9.15706 15.046 9.49182 15.5659 9.49182H19.7193C20.8818 9.49182 21.3651 10.9794 20.4247 11.6626L17.0645 14.104C16.6439 14.4095 16.4679 14.9512 16.6286 15.4456L17.912 19.3958C18.2713 20.5013 17.0059 21.4207 16.0654 20.7374L12.7052 18.2961C12.2846 17.9905 11.7151 17.9905 11.2945 18.2961L7.93434 20.7374C6.99388 21.4207 5.72851 20.5013 6.08773 19.3958L7.37121 15.4456C7.53186 14.9512 7.35587 14.4095 6.93529 14.104L3.57508 11.6626C2.63463 10.9794 3.11796 9.49182 4.28043 9.49182H8.43387C8.95374 9.49182 9.41448 9.15706 9.57513 8.66264L10.8586 4.71248Z"
                      fill="url(#b)"
                    />
                    <defs>
                      <linearGradient
                        id="b"
                        x1="3.07813"
                        y1="3.8833"
                        x2="23.0483"
                        y2="6.90161"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor="#f9a825" />
                        <stop offset="100%" stopColor="#fff59d" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10.8586 4.71248C11.2178 3.60691 12.7819 3.60691 13.1412 4.71248L14.4246 8.66264C14.5853 9.15706 15.046 9.49182 15.5659 9.49182H19.7193C20.8818 9.49182 21.3651 10.9794 20.4247 11.6626L17.0645 14.104C16.6439 14.4095 16.4679 14.9512 16.6286 15.4456L17.912 19.3958C18.2713 20.5013 17.0059 21.4207 16.0654 20.7374L12.7052 18.2961C12.2846 17.9905 11.7151 17.9905 11.2945 18.2961L7.93434 20.7374C6.99388 21.4207 5.72851 20.5013 6.08773 19.3958L7.37121 15.4456C7.53186 14.9512 7.35587 14.4095 6.93529 14.104L3.57508 11.6626C2.63463 10.9794 3.11796 9.49182 4.28043 9.49182H8.43387C8.95374 9.49182 9.41448 9.15706 9.57513 8.66264L10.8586 4.71248Z"
                      fill="url(#b)"
                    />
                    <defs>
                      <linearGradient
                        id="b"
                        x1="3.07813"
                        y1="3.8833"
                        x2="23.0483"
                        y2="6.90161"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor="#f9a825" />
                        <stop offset="100%" stopColor="#fff59d" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10.8586 4.71248C11.2178 3.60691 12.7819 3.60691 13.1412 4.71248L14.4246 8.66264C14.5853 9.15706 15.046 9.49182 15.5659 9.49182H19.7193C20.8818 9.49182 21.3651 10.9794 20.4247 11.6626L17.0645 14.104C16.6439 14.4095 16.4679 14.9512 16.6286 15.4456L17.912 19.3958C18.2713 20.5013 17.0059 21.4207 16.0654 20.7374L12.7052 18.2961C12.2846 17.9905 11.7151 17.9905 11.2945 18.2961L7.93434 20.7374C6.99388 21.4207 5.72851 20.5013 6.08773 19.3958L7.37121 15.4456C7.53186 14.9512 7.35587 14.4095 6.93529 14.104L3.57508 11.6626C2.63463 10.9794 3.11796 9.49182 4.28043 9.49182H8.43387C8.95374 9.49182 9.41448 9.15706 9.57513 8.66264L10.8586 4.71248Z"
                      fill="url(#b)"
                    />
                    <defs>
                      <linearGradient
                        id="b"
                        x1="3.07813"
                        y1="3.8833"
                        x2="23.0483"
                        y2="6.90161"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor="#f9a825" />
                        <stop offset="100%" stopColor="#fff59d" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
                <span className="ml-2 text-base font-normal text-white">
                  {' '}
                  4.1/5{' '}
                </span>
                <span className="ml-1 text-base font-normal text-gray-500">
                  {' '}
                  (900k Reviews){' '}
                </span>
              </div>
            </div>
          </div>

          <div className="relative">
            {/* <div className="absolute inset-0">
              <img
                className="object-cover w-full h-full opacity-50"
                src="https://landingfoliocom.imgix.net/store/collection/dusk/images/noise.png"
                alt=""
              />
            </div> */}

            <Image
              className="relative w-full max-w-md mx-auto"
              src={bg}
              width={550}
              height={550}
              alt=""
            />
          </div>
        </div>
      </div>
    </section>
  );
};
export default Hero;
