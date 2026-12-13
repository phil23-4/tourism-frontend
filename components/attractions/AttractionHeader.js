import { MapPinIcon } from '@heroicons/react/24/outline';
import RatingStars from '../common/RatingStars';

export default function AttractionHeader({ attraction }) {

  return (
    <div className="mx-auto mt-16 max-w-2xl sm:px-6  lg:max-w-7xl  lg:px-8">
         <h1 className="text-2xl font-extrabold tracking-wider text-gray-200 lg:text-6xl">
           {attraction.attractionName}
         </h1>
   
         <div className="flex items-center mt-4">
           <MapPinIcon className="h-6 w-6 text-gray-300" />
           <span className="ml-2 text-sm lg:text-xl font-medium text-gray-300  pr-3">
             {attraction.location?.address || attraction.destination?.name || 'Zimbabwe'}
           </span>
           <div className="h-6 w-6 text-gray-300 ml-2">
           <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6">
  <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z" />
  <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6Z" />
</svg>

           </div>
           <span className="ml-2 text-sm lg:text-xl font-medium text-gray-300  pr-3">
             {attraction.category} 
           </span>
           <div className="hidden lg:block pl-3 border-l border-gray-200  items-center">
             <RatingStars
               rating={attraction.ratingsAverage}
               reviews={attraction.reviews?.length || 0}
               size="large"
               font="large"
             />
           </div>
         </div>
       </div>
  );
}
