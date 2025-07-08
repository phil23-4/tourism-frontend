import { useState } from 'react';
import TabNavigation from '../components/common/Tabs';
import Layout from '../components/common/Layout/layout';
import {
  HomeIcon,
  LocationMarkerIcon,
  ArchiveIcon,
  CashIcon,
  MoonIcon,
  OfficeBuildingIcon,
  HashtagIcon,
  HeartIcon,
  UserGroupIcon,
  StarIcon,
  SparklesIcon,
  PaperClipIcon,
} from '@heroicons/react/outline';

const tabIcons = {
  nearby: LocationMarkerIcon,
  beach: ArchiveIcon,
  mountain: MoonIcon,
  city: OfficeBuildingIcon,
  cabin: HashtagIcon,
  'national-parks': SparklesIcon,
  budget: CashIcon,
  unique: StarIcon,
  family: UserGroupIcon,
  romantic: HeartIcon,
  'pet-friendly': PaperClipIcon,
};

export default function Test() {
  const [tabs] = useState([
    {
      id: 'all',
      label: 'All Locations',
      icon: 'location',
    },
    {
      id: 'nearby',
      label: 'Near me',
      icon: 'nearby',
    },
    {
      id: 'national-parks',
      label: 'National Parks',
      icon: 'national-parks',
    },
  ]);

  const [spots] = useState([
    {
      id: 1,
      category: 'national-parks',
      title: 'Victoria Falls National Park',
      location: 'Harare, Zimbabwe',
      videoUrl:
        'https://res.cloudinary.com/deqtri7ja/video/upload/v1744448598/Let_the_adventures_begin_dont_miss_out_on_all_the_fun_zimbho_activities_ktdeou.mp4',
      images: [
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457539/adventure_sfbvsg.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457543/adventure-2_e7bx3w.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457597/adventure-3_tnzgsg.jpg',
      ],
      href: '/attractions/victoria-falls-national-park',
    },
    {
      id: 2,
      category: 'national-parks',
      title: 'Serengeti National Park',
      location: 'Serengeti, Tanzania',
      videoUrl:
        'https://res.cloudinary.com/deqtri7ja/video/upload/v1744448598/Let_the_adventures_begin_dont_miss_out_on_all_the_fun_zimbho_activities_ktdeou.mp4',
      images: [
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457539/adventure_sfbvsg.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457543/adventure-2_e7bx3w.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457597/adventure-3_tnzgsg.jpg',
      ],
      href: '/attractions/serengeti-national-park',
    },
    {
      id: 3,
      category: 'national-parks',
      title: 'Kruger National Park',
      location: 'Mpumalanga, South Africa',
      videoUrl:
        'https://res.cloudinary.com/deqtri7ja/video/upload/v1744448598/Let_the_adventures_begin_dont_miss_out_on_all_the_fun_zimbho_activities_ktdeou.mp4',
      images: [
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457539/adventure_sfbvsg.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457543/adventure-2_e7bx3w.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457597/adventure-3_tnzgsg.jpg',
      ],
      href: '/attractions/kruger-national-park',
    },
    {
      id: 4,
      category: 'national-parks',
      title: 'Mount Kilimanjaro National Park',
      location: 'Kilimanjaro, Tanzania',
      videoUrl:
        'https://res.cloudinary.com/deqtri7ja/video/upload/v1744448598/Let_the_adventures_begin_dont_miss_out_on_all_the_fun_zimbho_activities_ktdeou.mp4',
      images: [
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457539/adventure_sfbvsg.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457543/adventure-2_e7bx3w.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457597/adventure-3_tnzgsg.jpg',
      ],
      href: '/attractions/mount-kilimanjaro-national-park',
    },
  ]);

  const [selectedTab, setSelectedTab] = useState(0);

  return (
    <Layout NavBarComponent={false}>
      <div className="text-white bg-black min-h-screen">
        {/* Add padding-top for main navbar */}
        <TabNavigation
          key={1}
          tabs={tabs}
          tabIcons={tabIcons}
          selectedTab={selectedTab}
          setSelectedTab={setSelectedTab}
          items={spots}
        />
      </div>
    </Layout>
  );
}
