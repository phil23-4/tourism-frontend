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
    <div className="flex items-center gap-4 rounded-2xl border border-[#ebe8e1] bg-white p-4">
      <div className="flex-none">
        {photo ? (
          <Image
            src={photo}
            alt={name}
            width={60}
            height={60}
            className="h-[52px] w-[52px] rounded-full bg-[#efede6] object-cover"
          />
        ) : (
          <div className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#f1efe9] text-lg font-medium text-ink">
            {name.charAt(0)}
          </div>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="text-base font-medium text-ink">
          {role}: <span className="font-normal">{name}</span>
        </h3>
        <p className="mt-1 text-sm text-ink-muted">Guiding this tour.</p>
      </div>
    </div>
  );
}
