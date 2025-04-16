import { ChatAlt2Icon, BadgeCheckIcon } from '@heroicons/react/outline';
import Image from 'next/image';
import Information from './InformationCard';
export default function TourGuidesInfo({ guide, index }) {
  return (
    <div>
      <div
        key={index}
        className="flex mt-6 gap-4 border-b pb-4 border-gray-700"
      >
        <div className="flex">
          <Image
            src={guide.image}
            alt="Profile"
            width={60}
            height={60}
            className="rounded-2xl bg-slate-500"
          />
          <div className="mx-4">
            <h3 className="text-xl text-gray-200 font-medium">
              {guide.role}: <span className="font-normal"> {guide.name} </span>
            </h3>
            <div className="flex mt-1 flex-row gap-8">
              <div className="flex flex-row gap-1">
                <ChatAlt2Icon className="h-5 w-5 text-gray-200" />
                <p className="text-sm text-gray-200 ">
                  Guides in {guide.language}
                </p>
              </div>
              <div className="flex flex-row gap-1">
                <BadgeCheckIcon className="h-5 w-5 text-gray-200" />
                <p className="text-sm text-gray-200 ">{guide.experience}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 text-gray-200">
        <p>{guide.description} </p>
        <div className="flex flex-row gap-4 mt-6">
          {guide.info.map((info, index) => (
            <Information item={info} index={index} />
          ))}
        </div>
      </div>
    </div>
  );
}
