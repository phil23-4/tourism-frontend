/* eslint-disable react/jsx-key */
'use-client';
import { Bars3Icon, XMarkIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../../hooks/useAuth';

import logo from './../../../public/visit_zim_logo_white.png';

const navigation = {
  categories: [
    {
      id: 'tourism',
      name: 'Tourism',
      href: '/',
      featured: [
        {
          name: 'Tourist stories',
          href: '#',
          imageSrc:
            'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner 16:9/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
          imageAlt: 'Tourist stories.',
          summary: 'Lorem ipsum delores',
          icon: 'M0.975821 6.92249C0.43689 6.92249 -3.50468e-07 7.34222 -3.27835e-07 7.85999C-3.05203e-07 8.37775 0.43689 8.79749 0.975821 8.79749L12.7694 8.79748L7.60447 13.7596C7.22339 14.1257 7.22339 14.7193 7.60447 15.0854C7.98555 15.4515 8.60341 15.4515 8.98449 15.0854L15.6427 8.68862C16.1191 8.23098 16.1191 7.48899 15.6427 7.03134L8.98449 0.634573C8.60341 0.268455 7.98555 0.268456 7.60447 0.634573C7.22339 1.00069 7.22339 1.59428 7.60447 1.9604L12.7694 6.92248L0.975821 6.92249Z',
          more: 'Learn more',
        },
      ],
      sections_0: [
        {
          id: 'destination',
          name: 'Attractions',
          href: '/attractions',
          more: 'View all attractions',
          items: [
            {
              name: 'Natural Wonders',
              href: '#',
              fill_rule: '',
              // Mountains and waterfall icon
              icon: 'M8 16.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM4 4.732l3-1.5v8.918L4 13.732V4.732zm4.5 0l3-1.5v8.918l-3 1.5V4.732zM2 5l3-1.5L8 5l3-1.5L14 5v9l-3-1.5L8 14l-3-1.5L2 14V5z',
            },
            {
              name: 'Living Heritage',
              href: '#',
              fill_rule: '',
              // Cultural buildings icon
              icon: 'M8.707 1.5a1 1 0 0 0-1.414 0L.646 8.146a.5.5 0 0 0 .708.708L8 2.207l6.646 6.647a.5.5 0 0 0 .708-.708L13 5.793V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v1.293L8.707 1.5Z',
            },
            {
              name: 'Ancient Zimbabwe',
              href: '#',
              fill_rule: '',
              // Historic ruins icon
              icon: 'M14.763.075A.5.5 0 0 1 15 .5v15a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5V14h-1v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V10a.5.5 0 0 1 .342-.474L6 7.64V4.5a.5.5 0 0 1 .276-.447l8-4a.5.5 0 0 1 .487.022ZM6 8.694 1 10.36V15h5V8.694ZM7 15h2v-1.5a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 .5.5V15h2V1.309l-7 3.5V15Z',
            },
            {
              name: 'Art & Culture',
              href: '#',
              fill_rule: '',
              // Art palette icon
              icon: 'M8 5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm4 3a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM5.5 7a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm.5 6a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
            },
            {
              name: 'Wildlife Encounters',
              href: '#',
              fill_rule: '',
              // Wildlife paw print icon
              icon: 'M6.428 1.151C6.708.591 7.213 0 8 0s1.292.592 1.572 1.151C9.861 1.73 10 2.431 10 3c0 1.108-.436 2-1 2s-1-.892-1-2c0-.431.067-.962.182-1.051a.5.5 0 0 0 .116-.454.5.5 0 0 0-.298-.387A.5.5 0 0 0 8 1c-.178 0-.33.097-.405.24C7.523 1.332 7 2.16 7 3c0 1.108.436 2 1 2s1-.892 1-2c0-.569.139-1.269.428-1.849Z',
            },
            {
              name: 'Natural Treasures',
              href: '#',
              fill_rule: '',
              // Gem/diamond icon
              icon: 'M3.1.7a.5.5 0 0 1 .4-.2h9a.5.5 0 0 1 .4.2l2.976 3.974c.149.185.156.457.01.657L8.4 15.3a.5.5 0 0 1-.8 0L.1 5.3a.5.5 0 0 1 0-.6l3-4zm11.386 3.785-1.806-2.41-.776 2.413 2.582-.003zm-3.633.004.961-2.989H4.186l.963 2.995 5.704-.006zM5.47 5.495 8 13.366l2.532-7.876-5.062.005zm-1.371-.999-.78-2.422-1.818 2.425 2.598-.003zM1.499 5.5l5.113 6.817-2.192-6.82L1.5 5.5zm7.889 6.817 5.123-6.83-2.928.002-2.195 6.828z',
            },
            {
              name: 'Green Spaces',
              href: '#',
              fill_rule: '',
              // Tree/park icon
              icon: 'M8.416.223a.5.5 0 0 0-.832 0l-3 4.5A.5.5 0 0 0 5 5.5h.098L3.076 8.735A.5.5 0 0 0 3.5 9.5h.191l-1.638 3.276a.5.5 0 0 0 .447.724H7V16h2v-2.5h4.5a.5.5 0 0 0 .447-.724L12.31 9.5h.191a.5.5 0 0 0 .424-.765L10.902 5.5H11a.5.5 0 0 0 .416-.777l-3-4.5z',
            },
          ],
        },
      ],
      sections_1: [
        {
          id: 'interests',
          name: 'Things to Do',
          href: '/attractions',
          items: [
            { name: 'Sports and Adventure', href: '#', icon: '' },
            { name: 'Culture and Heritage', href: '#', icon: '' },
            { name: 'Wildlife and Nature', href: '#', icon: '' },
          ],
        },
      ],
      sections_2: [
        {
          id: 'plan',
          name: 'Plan your Trip',
          href: '/attractions',
          items: [
            { name: 'Getting Here', href: '#', icon: '' },
            { name: 'Accomodation', href: '#', icon: '' },
            { name: 'Visa Information', href: '#', icon: '' },
          ],
        },
      ],
    },
    {
      id: 'investment',
      name: 'Investment',
      href: '/investment',
      featured: [
        {
          name: 'Investor stories',
          href: '#',
          imageSrc:
            'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner 16:9/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
          imageAlt: 'Investor stories.',
          summary: 'Lorem ipsum delores',
          icon: 'M0.975821 6.92249C0.43689 6.92249 -3.50468e-07 7.34222 -3.27835e-07 7.85999C-3.05203e-07 8.37775 0.43689 8.79749 0.975821 8.79749L12.7694 8.79748L7.60447 13.7596C7.22339 14.1257 7.22339 14.7193 7.60447 15.0854C7.98555 15.4515 8.60341 15.4515 8.98449 15.0854L15.6427 8.68862C16.1191 8.23098 16.1191 7.48899 15.6427 7.03134L8.98449 0.634573C8.60341 0.268455 7.98555 0.268456 7.60447 0.634573C7.22339 1.00069 7.22339 1.59428 7.60447 1.9604L12.7694 6.92248L0.975821 6.92249Z',
          more: 'Learn more',
        },
      ],
      sections_1: [
        {
          id: 'reason',
          name: 'Why Invest in Zimbabwe',
          href: '#',
          items: [
            {
              name: '5 reasons to invest',
              href: '#',
              fill_rule: '',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
            {
              name: 'Investment Incentives',
              href: '#',
              fill_rule: '',
              icon: 'M11.251.068a.5.5 0 0 1 .227.58L9.677 6.5H13a.5.5 0 0 1 .364.843l-8 8.5a.5.5 0 0 1-.842-.49L6.323 9.5H3a.5.5 0 0 1-.364-.843l8-8.5a.5.5 0 0 1 .615-.09zM4.157 8.5H7a.5.5 0 0 1 .478.647L6.11 13.59l5.732-6.09H9a.5.5 0 0 1-.478-.647L9.89 2.41 4.157 8.5z',
            },
          ],
        },
      ],
      sections_0: [
        {
          id: 'opportunities',
          name: 'Investment Opportunities',
          more: 'View all sectors',
          items: [
            {
              name: 'Energy',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },

            {
              name: 'Mining',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },

            {
              name: 'Tourism',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
            {
              name: 'Agriculture',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },

            {
              name: 'Health Services',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
          ],
        },
      ],
      sections_2: [
        {
          id: 'howTo',
          name: 'How to Invest in Zimbabwe',
          href: '/investment',
          items: [
            { name: 'Investment Registration', href: '#', icon: '' },
            { name: 'Environmental Impact Assessment', href: '#', icon: '' },
            { name: 'Visas and Permits', href: '#', icon: '' },
          ],
        },
      ],
    },
    {
      id: 'operators',
      name: 'Operators',
      href: '/operators',
      featured: [
        {
          name: 'Featured Operator',
          href: '#',
          imageSrc:
            'https://res.cloudinary.com/deqtri7ja/image/upload/t_Banner 16:9/v1744503818/white-paper-texture-background_xhboec_reecnv.png',
          imageAlt: 'Investor stories.',
          summary: 'Lorem ipsum delores',
          icon: 'M0.975821 6.92249C0.43689 6.92249 -3.50468e-07 7.34222 -3.27835e-07 7.85999C-3.05203e-07 8.37775 0.43689 8.79749 0.975821 8.79749L12.7694 8.79748L7.60447 13.7596C7.22339 14.1257 7.22339 14.7193 7.60447 15.0854C7.98555 15.4515 8.60341 15.4515 8.98449 15.0854L15.6427 8.68862C16.1191 8.23098 16.1191 7.48899 15.6427 7.03134L8.98449 0.634573C8.60341 0.268455 7.98555 0.268456 7.60447 0.634573C7.22339 1.00069 7.22339 1.59428 7.60447 1.9604L12.7694 6.92248L0.975821 6.92249Z',
          more: 'Learn more',
        },
      ],
      sections_0: [
        {
          id: 'registration',
          name: 'Operator Registration Requirements',
          more: 'View all categories',
          href: '#',
          items: [
            {
              name: 'General Requirements (All categories)',
              href: '#',
              fill_rule: '',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
            {
              name: 'Hunting Operators Additional Requirements',
              href: '#',
              fill_rule: '',
              icon: 'M11.251.068a.5.5 0 0 1 .227.58L9.677 6.5H13a.5.5 0 0 1 .364.843l-8 8.5a.5.5 0 0 1-.842-.49L6.323 9.5H3a.5.5 0 0 1-.364-.843l8-8.5a.5.5 0 0 1 .615-.09zM4.157 8.5H7a.5.5 0 0 1 .478.647L6.11 13.59l5.732-6.09H9a.5.5 0 0 1-.478-.647L9.89 2.41 4.157 8.5z',
            },
            {
              name: 'Accommodation and Restaurants Additional Requirements',
              href: '#',
              fill_rule: '',
              icon: [
                'M5.5 7a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1h-5zM5 9.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5zm0 2a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2a.5.5 0 0 1-.5-.5z',
                'M9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.5L9.5 0zm0 1v2A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z',
              ],
            },
            /*  {
              name: 'Boats & Houseboats and BCY Additional Requirements',
              href: '#',
              fill_rule: '',
              icon: [
                'M5.5 7a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1h-5zM5 9.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5zm0 2a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2a.5.5 0 0 1-.5-.5z',
                'M9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.5L9.5 0zm0 1v2A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z',
              ],
            }, */
            {
              name: 'Car Hire and Tour Operators Additional Requirements',
              href: '#',
              fill_rule: '',
              icon: [
                'M5.5 7a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1h-5zM5 9.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5zm0 2a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2a.5.5 0 0 1-.5-.5z',
                'M9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.5L9.5 0zm0 1v2A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z',
              ],
            },
            /* {
              name: 'Visitor Attractions Additional Requirements',
              href: '#',
              fill_rule: '',
              icon: [
                'M5.5 7a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1h-5zM5 9.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5zm0 2a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2a.5.5 0 0 1-.5-.5z',
                'M9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.5L9.5 0zm0 1v2A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z',
              ],
            }, */
            /* {
              name: 'External Tour Operators Additional Requirements',
              href: '#',
              fill_rule: '',
              icon: [
                'M5.5 7a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1h-5zM5 9.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5zm0 2a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2a.5.5 0 0 1-.5-.5z',
                'M9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.5L9.5 0zm0 1v2A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z',
              ],
            }, */
            {
              name: 'Travel Agencies Additional Requirements',
              href: '#',
              fill_rule: '',
              icon: [
                'M5.5 7a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1h-5zM5 9.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5zm0 2a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2a.5.5 0 0 1-.5-.5z',
                'M9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.5L9.5 0zm0 1v2A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z',
              ],
            },
          ],
        },
      ],
      sections_1: [
        {
          id: 'operators',
          name: 'Registered Operators',
          more: 'View all',
          path: 'M0.975821 6.92249C0.43689 6.92249 -3.50468e-07 7.34222 -3.27835e-07 7.85999C-3.05203e-07 8.37775 0.43689 8.79749 0.975821 8.79749L12.7694 8.79748L7.60447 13.7596C7.22339 14.1257 7.22339 14.7193 7.60447 15.0854C7.98555 15.4515 8.60341 15.4515 8.98449 15.0854L15.6427 8.68862C16.1191 8.23098 16.1191 7.48899 15.6427 7.03134L8.98449 0.634573C8.60341 0.268455 7.98555 0.268456 7.60447 0.634573C7.22339 1.00069 7.22339 1.59428 7.60447 1.9604L12.7694 6.92248L0.975821 6.92249Z',
          items: [
            {
              name: 'Hotels',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
            {
              name: 'Travel Agencies',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
            {
              name: 'Tour Operators',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
            {
              name: 'Safari Operators',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
            {
              name: 'Restaurants',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
            {
              name: 'Bed and Breakfast',
              href: '#',
              icon: 'M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z',
            },
          ],
        },
      ],
      sections_2: [
        {
          id: 'licensing',
          name: 'Operator Licensing',
          href: '/operators',
          items: [
            { name: 'New License Registration', href: '#', icon: '' },
            { name: 'License Renewal', href: '#', icon: '' },
          ],
        },
      ],
    },
  ],
  nav: [
    {
      id: 5,
      name: 'Events',
      href: '/events',
    },
    {
      id: 6,
      name: 'News',
      href: '/news',
    },
  ],
};

export default function Navbar({ isTransparent = false }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const { user, isAuthenticated, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    setIsMobileMenuOpen(false);
    router.push('/');
  };

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 0;
      setScrolled(isScrolled);
    };

    // Add scroll event listener
    window.addEventListener('scroll', handleScroll);

    // Initialize scroll state
    handleScroll();

    // Clean up
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Add function to close menu when clicking a link
  const handleMobileMenuClose = () => {
    setIsMobileMenuOpen(false);
  };

  // Add this useEffect to handle body scroll lock
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  function classNames(...classes) {
    return classes.filter(Boolean).join(' ');
  }

  // Modify the nav className to conditionally apply background styles
  const navClassNames = classNames(
    'transition-all duration-300 fixed w-full z-[100]',
    scrolled
      ? 'bg-dark/95 backdrop-blur-lg shadow-lg'
      : isTransparent
      ? 'bg-transparent'
      : 'bg-dark'
  );

  return (
    <header className="fixed w-full z-[100]">
      <nav className={navClassNames} aria-label="Main navigation">
        <div className="max-w-[85rem] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link key={'logo'} href="/">
              <a className="flex-shrink-0" aria-label="Discover Zimbabwe Home">
                <Image
                  src={logo}
                  alt="Discover Zimbabwe"
                  width={90}
                  height={40}
                  priority
                  quality={95}
                />
              </a>
            </Link>
            <div className="hidden lg:flex lg:mx-auto lg:items-center  lg:w-auto lg:space-x-10">
              {navigation.categories.map((category) => (
                <div className="hs-dropdown group [--strategy:static] md:[--strategy:absolute] [--adaptive:none] md:[--trigger:hover] md:py-4">
                  <>
                    <Link key={category.id} href={category.href}>
                      <a className="flex items-center group w-full text-sm font-semibold text-gray-100 hover:text-yellow-200 transition ease-in-out  duration-300  hover:underline hover:underline-offset-[24px] hover:decoration-4">
                        {category.name}
                        <svg
                          className="ml-2 w-2.5 h-2.5 text-gray-100 group-hover:rotate-180"
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M2 5L8.16086 10.6869C8.35239 10.8637 8.64761 10.8637 8.83914 10.6869L15 5"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                          ></path>
                        </svg>
                      </a>
                    </Link>
                    <div className="hs-dropdown-menu transition-[opacity,margin] duration-[0.1ms]  md:duration-[150ms] hs-dropdown-open:opacity-100  opacity-0 md:w-[705px] lg:w-[905px] hidden z-10 top-full left-10 overflow-hidden bg-dark  shadow-lg rounded-lg divide-white before:absolute before:-top-5 before:left-0 before:w-full before:h-5">
                      {category.sections_0.map((section) => (
                        <div className="grid grid-cols-2 md:grid-cols-10">
                          <div className="md:col-span-3">
                            <div className="flex flex-col py-6 px-3 md:px-6">
                              <div className="space-y-4">
                                <span className="mb-2 text-sm font-medium text-gray-100">
                                  {section.name}
                                </span>

                                {section.items.map((item) => (
                                  <a
                                    key={item.id}
                                    className="flex gap-x-4 text-gray-400 hover:text-yellow-200"
                                    href="#"
                                  >
                                    <svg
                                      className="flex-shrink-0 w-4 h-4 mt-0.5 text-gray-400"
                                      xmlns="http://www.w3.org/2000/svg"
                                      width="16"
                                      height="16"
                                      fill="currentColor"
                                      viewBox="0 0 16 16"
                                    >
                                      <path
                                        fillRule={item.fill_rule}
                                        d={item.icon}
                                      />
                                    </svg>
                                    <div>
                                      <p className="text-xs">{item.name}</p>
                                    </div>
                                  </a>
                                ))}
                              </div>
                              <div className="flex mt-4 group">
                                <Link key={'attractions'} href="/attractions">
                                  <a
                                    key={22}
                                    className="mt-3 inline-flex items-center gap-x-2 text-xs font-medium text-gray-100 hover:text-yellow-200"
                                  >
                                    {section.more}
                                    <svg
                                      className="w-2.5 h-2.5 transition ease-in-out group-hover:translate-x-1"
                                      width="16"
                                      height="16"
                                      viewBox="0 0 16 16"
                                      fill="none"
                                      xmlns="http://www.w3.org/2000/svg"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        clipRule="evenodd"
                                        d="M0.975821 6.92249C0.43689 6.92249 -3.50468e-07 7.34222 -3.27835e-07 7.85999C-3.05203e-07 8.37775 0.43689 8.79749 0.975821 8.79749L12.7694 8.79748L7.60447 13.7596C7.22339 14.1257 7.22339 14.7193 7.60447 15.0854C7.98555 15.4515 8.60341 15.4515 8.98449 15.0854L15.6427 8.68862C16.1191 8.23098 16.1191 7.48899 15.6427 7.03134L8.98449 0.634573C8.60341 0.268455 7.98555 0.268456 7.60447 0.634573C7.22339 1.00069 7.22339 1.59428 7.60447 1.9604L12.7694 6.92248L0.975821 6.92249Z"
                                        fill="currentColor"
                                      />
                                    </svg>
                                  </a>
                                </Link>
                              </div>
                            </div>
                          </div>
                          {category.sections_1.map((section) => (
                            <div className="md:col-span-3">
                              <div className="flex flex-col py-6 px-3 md:px-6">
                                <div className="space-y-4">
                                  <span className="mb-2 text-sm font-medium text-gray-100">
                                    {section.name}
                                  </span>
                                  {section.items.map((item) => (
                                    <a
                                      key={item.id}
                                      className="flex gap-x-4 text-gray-400 hover:text-yellow-200"
                                      href="#"
                                    >
                                      <svg
                                        className="flex-shrink-0 w-4 h-4 mt-0.5 text-gray-400"
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="16"
                                        height="16"
                                        fill="currentColor"
                                        viewBox="0 0 16 16"
                                      >
                                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z" />
                                        <path d="M5.255 5.786a.237.237 0 0 0 .241.247h.825c.138 0 .248-.113.266-.25.09-.656.54-1.134 1.342-1.134.686 0 1.314.343 1.314 1.168 0 .635-.374.927-.965 1.371-.673.489-1.206 1.06-1.168 1.987l.003.217a.25.25 0 0 0 .25.246h.811a.25.25 0 0 0 .25-.25v-.105c0-.718.273-.927 1.01-1.486.609-.463 1.244-.977 1.244-2.056 0-1.511-1.276-2.241-2.673-2.241-1.267 0-2.655.59-2.75 2.286zm1.557 5.763c0 .533.425.927 1.01.927.609 0 1.028-.394 1.028-.927 0-.552-.42-.94-1.029-.94-.584 0-1.009.388-1.009.94z" />
                                      </svg>
                                      <div>
                                        <p className="text-xs">{item.name}</p>
                                      </div>
                                    </a>
                                  ))}
                                </div>
                                {category.sections_2.map((section) => (
                                  <div className="mt-7 space-y-4">
                                    <span className="mb-2 text-sm font-medium text-gray-100">
                                      {section.name}
                                    </span>
                                    {section.items.map((item) => (
                                      <a
                                        key={item.id}
                                        className="flex gap-x-4 text-gray-400 hover:text-yellow-200"
                                        href="#"
                                      >
                                        <svg
                                          className="flex-shrink-0 w-4 h-4 mt-0.5 text-gray-400"
                                          xmlns="http://www.w3.org/2000/svg"
                                          width="16"
                                          height="16"
                                          fill="currentColor"
                                          viewBox="0 0 16 16"
                                        >
                                          <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z" />
                                          <path d="M5.255 5.786a.237.237 0 0 0 .241.247h.825c.138 0 .248-.113.266-.25.09-.656.54-1.134 1.342-1.134.686 0 1.314.343 1.314 1.168 0 .635-.374.927-.965 1.371-.673.489-1.206 1.06-1.168 1.987l.003.217a.25.25 0 0 0 .25.246h.811a.25.25 0 0 0 .25-.25v-.105c0-.718.273-.927 1.01-1.486.609-.463 1.244-.977 1.244-2.056 0-1.511-1.276-2.241-2.673-2.241-1.267 0-2.655.59-2.75 2.286zm1.557 5.763c0 .533.425.927 1.01.927.609 0 1.028-.394 1.028-.927 0-.552-.42-.94-1.029-.94-.584 0-1.009.388-1.009.94z" />
                                        </svg>
                                        <div>
                                          <p className="text-xs">{item.name}</p>
                                        </div>
                                      </a>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                          <div className="col-span-full md:col-span-4">
                            {category.featured.map((item) => (
                              <div className="flex flex-col h-full bg-blend-overlay bg-yellow-300 p-6 ">
                                <span className="text-sm font-medium  text-dark/95">
                                  {item.name}
                                </span>

                                <a
                                  className="mt-4 group"
                                  href={item.href}
                                  key={item.name}
                                >
                                  <div className="aspect-w-16 aspect-h-9">
                                    <Image
                                      className="w-full object-cover rounded-lg sepia brightness-75"
                                      src={item.imageSrc}
                                      alt={item.imageAlt}
                                      fill
                                    />
                                  </div>
                                  <div className="mt-2">
                                    <p className="text-dark/90">
                                      {item.summary}
                                    </p>
                                    <p className="mt-3 inline-flex items-center gap-x-2 text-xs font-medium text-dark/80">
                                      {item.more}
                                      <svg
                                        className="w-2.5 h-2.5 transition ease-in-out group-hover:translate-x-1"
                                        width="16"
                                        height="16"
                                        viewBox="0 0 16 16"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                      >
                                        <path
                                          fillRule="evenodd"
                                          clipRule="evenodd"
                                          d={item.icon}
                                          fill="currentColor"
                                        />
                                      </svg>
                                    </p>
                                  </div>
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                </div>
              ))}

              {navigation.nav.map((page) => (
                <div className="ml-8 text-sm font-semibold text-gray-100 hover:text-yellow-200">
                  <Link
                    key={page.name}
                    href={page.href}
                    aria-current={page.href}
                  >
                    {page.name}
                  </Link>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="lg:hidden -my-1 ml-6 -mr-1 flex items-center justify-center"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-expanded={isMobileMenuOpen}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <XMarkIcon className="h-8 w-8 text-gray-100" />
              ) : (
                <Bars3Icon className="h-8 w-8 text-gray-100" />
              )}
            </button>

            <div className="hidden text-sm font-medium lg:ml-8 lg:flex lg:items-center">
              {isAuthenticated ? (
                <div className="flex items-center gap-x-3 sm:border-l sm:border-gray-300 sm:my-6 sm:pl-6">
                  <span className="text-gray-100">
                    {user?.username || 'Account'}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="text-gray-100 hover:text-yellow-200"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <Link key={'login'} href={`/login`}>
                  <a className="flex items-center gap-x-2  text-gray-100 hover:text-yellow-200 sm:border-l sm:border-gray-300 sm:my-6 sm:pl-6">
                    <svg
                      className="w-4 h-4"
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="currentColor"
                      viewBox="0 0 16 16"
                    >
                      <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4zm-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10c-2.29 0-3.516.68-4.168 1.332-.678.678-.83 1.418-.832 1.664h10z" />
                    </svg>
                    Sign in
                  </a>
                </Link>
              )}
              <Link key={'contact'} href="/contact">
                <a className="group inline-flex justify-center rounded-lg py-2.5 px-4 bg-yellow-300 text-black hover:bg-yellow-200  gap-2 -my-2.5 ml-8">
                  <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                    Contact us
                  </span>
                  <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                </a>
              </Link>
            </div>
          </div>
        </div>
      </nav>
      {/* Mobile menu */}
      <div
        className={`${
          isMobileMenuOpen ? 'block' : 'hidden'
        } lg:hidden fixed inset-0 z-[150] bg-dark/95 backdrop-blur-lg overflow-y-auto`}
      >
        <div className="flex flex-col h-full">
          {/* Fixed header */}
          <div className="sticky top-0 z-[160] flex items-center justify-between px-4 py-4 bg-dark border-b border-gray-800">
            <Link key={'logo'} href="/">
              <a className="flex-none" onClick={handleMobileMenuClose}>
                <span className="sr-only">Discover Zimbabwe</span>
                <Image
                  src={logo}
                  alt="Discover Zimbabwe"
                  width={90}
                  height={40}
                  quality={90}
                />
              </a>
            </Link>
            <button
              type="button"
              className="-mr-2 inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <span className="sr-only">Close menu</span>
              <XMarkIcon className="h-8 w-8 text-gray-100" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto bg-dark">
            <div className="px-4 py-6 space-y-6">
              {/* Categories */}
              {navigation.categories.map((category) => (
                <div key={category.name} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Link key={category.name} href={category.href}>
                      <a
                        className="text-lg font-medium text-gray-100"
                        onClick={handleMobileMenuClose}
                      >
                        {category.name}
                      </a>
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-y-4 gap-x-4">
                    {category.sections_0.map((section) => (
                      <div key={section.name} className="space-y-4">
                        <p className="text-sm font-medium text-gray-200">
                          {section.name}
                        </p>
                        <ul className="space-y-4">
                          {section.items.map((item) => (
                            <li key={item.name}>
                              <Link key={item.name} href={item.href}>
                                <a
                                  className="text-sm text-gray-400 hover:text-yellow-500"
                                  onClick={handleMobileMenuClose}
                                >
                                  {item.name}
                                </a>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Navigation items */}
              <div className="space-y-6">
                {navigation.nav.map((page) => (
                  <div key={page.name}>
                    <Link key={page.name} href={page.href}>
                      <a
                        className="text-lg font-medium text-gray-100 hover:text-yellow-500"
                        onClick={handleMobileMenuClose}
                      >
                        {page.name}
                      </a>
                    </Link>
                  </div>
                ))}
              </div>

              {/* Auth buttons */}
              <div className="space-y-6 border-t border-gray-800 pt-6">
                {isAuthenticated ? (
                  <div className="space-y-4">
                    <p className="text-center text-base font-medium text-gray-100">
                      Signed in as {user?.username || 'your account'}
                    </p>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center justify-center gap-x-2 text-base font-medium text-gray-100 hover:text-yellow-500"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <Link key={'login'} href="/login">
                    <a
                      className="flex items-center justify-center gap-x-2 text-base font-medium text-gray-100 hover:text-yellow-500"
                      onClick={handleMobileMenuClose}
                    >
                      <svg
                        className="w-4 h-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                      Sign in
                    </a>
                  </Link>
                )}
                <Link key={'tours'} href="/tours">
                  <a
                    className="group flex items-center gap-2 justify-center rounded-lg border border-transparent bg-yellow-300 px-4 py-2 text-base font-medium text-black hover:bg-yellow-200"
                    onClick={handleMobileMenuClose}
                  >
                    <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                      Contact us
                    </span>
                    <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                  </a>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
