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
  luxury: SparklesIcon,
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
      id: 'beach',
      label: 'Beach',
      icon: 'beach',
    },
    {
      id: 'mountain',
      label: 'Mountain',
      icon: 'mountain',
    },
    {
      id: 'city',
      label: 'City Apartments',
      icon: 'city',
    },
    {
      id: 'cabin',
      label: 'Cabin Getaways',
      icon: 'cabin',
    },
    {
      id: 'luxury',
      label: 'Luxury Villas',
      icon: 'luxury',
    },
    {
      id: 'budget',
      label: 'Budget Stays',
      icon: 'budget',
    },
    {
      id: 'unique',
      label: 'Unique Stays',
      icon: 'unique',
    },
    {
      id: 'family',
      label: 'Family-Friendly',
      icon: 'family',
    },
    {
      id: 'romantic',
      label: 'Romantic Getaways',
      icon: 'romantic',
    },
    {
      id: 'pet-friendly',
      label: 'Pet-Friendly',
      icon: 'pet-friendly',
    },
  ]);

  const [spots] = useState([
    {
      id: 1,
      category: 'luxury',
      title: 'Luxury Villa',
      location: 'Harare, Zimbabwe',
      price: '$200',
      beds: 3,
      baths: 2,
      guests: 6,
      videoUrl:
        'https://res.cloudinary.com/deqtri7ja/video/upload/v1744448598/Let_the_adventures_begin_dont_miss_out_on_all_the_fun_zimbho_activities_ktdeou.mp4',
      images: [
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457539/adventure_sfbvsg.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457543/adventure-2_e7bx3w.jpg',
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457597/adventure-3_tnzgsg.jpg',
      ],
    },
  ]);

  const [selectedTab, setSelectedTab] = useState(0);

  return (
    <div className="text-white bg-black min-h-screen">
      {/* Add padding-top for main navbar */}
      <TabNavigation
        tabs={tabs}
        tabIcons={tabIcons}
        selectedTab={selectedTab}
        setSelectedTab={setSelectedTab}
        spots={spots}
      />
    </div>
  );
}
