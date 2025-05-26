import { useState } from "react";
import TabNavigation from '../components/common/Tabs';
import Layout from "../components/common/Layout/layout";
import { HomeIcon, LocationMarkerIcon, ArchiveIcon, CashIcon, MoonIcon, OfficeBuildingIcon, HashtagIcon, HeartIcon, UserGroupIcon, StarIcon, SparklesIcon, PaperClipIcon } from "@heroicons/react/outline";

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
    'pet-friendly': PaperClipIcon
};

export default function Test() {

    const [tabs] = useState([
        {
            id: "all",
            label: "All Locations",
            icon: "location",
        },
        {
            id: "nearby",
            label: "Near me",
            icon: "nearby",
        },
        {
            id: "beach",
            label: "Beach",
            icon: "beach",
        },
        {
            id: "mountain",
            label: "Mountain",
            icon: "mountain",
        },
        {
            id: "city",
            label: "City Apartments",
            icon: "city",
        },
        {
            id: "cabin",
            label: "Cabin Getaways",
            icon: "cabin",
        },
        {
            id: "luxury",
            label: "Luxury Villas",
            icon: "luxury",
        },
        {
            id: "budget",
            label: "Budget Stays",
            icon: "budget",
        },
        {
            id: "unique",
            label: "Unique Stays",
            icon: "unique",
        },
        {
            id: "family",
            label: "Family-Friendly",
            icon: "family",
        },
        {
            id: "romantic",
            label: "Romantic Getaways",
            icon: "romantic",
        },
        {
            id: "pet-friendly",
            label: "Pet-Friendly",
            icon: "pet-friendly",
        },


    ]);

    const [spots] = useState([
        {
            id: 1,
            category: "beach",
            image: "https://res.cloudinary.com/deqtri7ja/image/upload/v1744656477/DJI_0020_bd6a6i.jpg",
            title: "Oceanfront Villa",
            location: "Malibu, California",
            price: "$1,200/night",
        },
        {
            id: 2,
            category: "mountain",
            image: "https://res.cloudinary.com/deqtri7ja/image/upload/v1744656477/DJI_0020_bd6a6i.jpg",
            title: "Mountain Retreat",
            location: "Aspen, Colorado",
            price: "$1,500/night",
        },
        {
            id: 3,
            category: "city",
            image: "https://res.cloudinary.com/deqtri7ja/image/upload/v1744656477/DJI_0020_bd6a6i.jpg",
            title: "City Apartment",
            location: "New York City, New York",
            price: "$300/night",
        },
        {
            id: 4,
            category: "cabin",
            image: "https://res.cloudinary.com/deqtri7ja/image/upload/v1744656477/DJI_0020_bd6a6i.jpg",
            title: "Cozy Cabin",
            location: "Lake Tahoe, California",
            price: "$400/night",
        },
        {
            id: 5,
            category: "luxury",
            image: "https://res.cloudinary.com/deqtri7ja/image/upload/v1744656477/DJI_0020_bd6a6i.jpg",
            title: "Luxury Villa",
            location: "Bora Bora, French Polynesia",
            price: "$2,500/night",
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

    )
}