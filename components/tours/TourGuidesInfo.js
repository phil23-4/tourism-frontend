import Image from 'next/image';

const ROLE_LABELS = {
  leadGuide: 'Lead guide',
  guide: 'Tour guide',
  admin: 'Administrator',
};

function getGuideName(guide) {
  const personalInfo = guide.profile?.personal_info || {};
  const fullName = [personalInfo.firstName, personalInfo.lastName]
    .filter(Boolean)
    .join(' ');

  return guide.username || fullName || 'Tour guide';
}

export default function TourGuidesInfo({ guide }) {
  if (!guide) return null;

  const name = getGuideName(guide);
  const role = ROLE_LABELS[guide.role] || 'Tour guide';
  const photo = guide.profile?.photo?.url;

  return (
    <div className="flex mt-6 gap-4 border-b pb-4 border-gray-700">
      <div className="flex-none">
        {photo ? (
          <Image
            src={photo}
            alt={name}
            width={60}
            height={60}
            className="rounded-full object-cover bg-slate-500"
          />
        ) : (
          <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-slate-500 text-xl text-gray-100">
            {name.charAt(0)}
          </div>
        )}
      </div>
      <div className="mx-4">
        <h3 className="text-xl text-gray-200 font-medium">
          {role}: <span className="font-normal">{name}</span>
        </h3>
        <p className="mt-1 text-sm text-gray-400">Guiding this tour.</p>
      </div>
    </div>
  );
}
