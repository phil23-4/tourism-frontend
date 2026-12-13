import { Fragment } from 'react';
import { Dialog, Disclosure, Transition } from '@headlessui/react';
import { MinusIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/solid';

/**
 * Shared mobile filter drawer for the attraction and tour listings.
 *
 * Filters apply immediately (the listing already filters locally), so the
 * footer's primary action closes the drawer and reports the result count.
 * Inputs are controlled by the parent's `activeFilters`, which keeps the
 * checkbox state correct when a filter is removed from a pill or "Clear all".
 */
export default function FilterDrawer({
  open,
  onClose,
  sections = [],
  activeFilters = {},
  onChange,
  onClear,
  resultCount = 0,
}) {
  const isChecked = (sectionId, value) =>
    Boolean(activeFilters?.[sectionId]?.[value]);

  return (
    <Transition.Root show={open} as={Fragment}>
      <Dialog as="div" className="relative z-[200] lg:hidden" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="transition-opacity ease-linear duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="transition-opacity ease-linear duration-300"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            aria-hidden="true"
            onClick={onClose}
          />
        </Transition.Child>

        <div className="fixed inset-0 flex">
          <Transition.Child
            as={Fragment}
            enter="transition ease-in-out duration-300 transform"
            enterFrom="translate-x-full"
            enterTo="translate-x-0"
            leave="transition ease-in-out duration-300 transform"
            leaveFrom="translate-x-0"
            leaveTo="translate-x-full"
          >
            <Dialog.Panel className="relative ml-auto flex h-full w-full max-w-xs flex-col bg-neutral-900 shadow-xl">
              <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-4">
                <Dialog.Title className="text-lg font-medium text-white">
                  Filters
                </Dialog.Title>
                <button
                  type="button"
                  autoFocus
                  onClick={onClose}
                  className="-mr-2 flex h-10 w-10 items-center justify-center rounded-md text-gray-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
                >
                  <span className="sr-only">Close filters</span>
                  <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-4">
                {sections.map((section) => (
                  <Disclosure
                    as="div"
                    key={section.id}
                    className="border-b border-neutral-800 py-4 last:border-0"
                    defaultOpen={false}
                  >
                    {({ open: isOpen }) => (
                      <>
                        <Disclosure.Button className="flex w-full items-center justify-between py-2 text-left text-gray-200">
                          <span className="font-medium text-white">
                            {section.name}
                          </span>
                          <span className="ml-6 flex items-center text-yellow-500">
                            {isOpen ? (
                              <MinusIcon className="h-5 w-5" aria-hidden="true" />
                            ) : (
                              <PlusIcon className="h-5 w-5" aria-hidden="true" />
                            )}
                          </span>
                        </Disclosure.Button>

                        <Disclosure.Panel className="pt-4">
                          <div className="space-y-4">
                            {section.options.map((option, index) => (
                              <label
                                key={option.value}
                                htmlFor={`mobile-filter-${section.id}-${index}`}
                                className="flex cursor-pointer items-center"
                              >
                                <input
                                  id={`mobile-filter-${section.id}-${index}`}
                                  type="checkbox"
                                  checked={isChecked(section.id, option.value)}
                                  onChange={(event) =>
                                    onChange(
                                      section.id,
                                      option.value,
                                      event.target.checked
                                    )
                                  }
                                  className="h-4 w-4 rounded border-gray-600 bg-neutral-800 text-yellow-500 focus:ring-yellow-500"
                                />
                                <span className="ml-3 text-sm text-gray-300">
                                  {option.label}
                                </span>
                              </label>
                            ))}
                          </div>
                        </Disclosure.Panel>
                      </>
                    )}
                  </Disclosure>
                ))}
              </div>

              <div className="mt-auto border-t border-neutral-800 bg-neutral-900 p-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClear}
                    className="inline-flex items-center justify-center rounded-lg px-3 py-3 text-sm font-medium text-gray-300 hover:bg-white/10"
                  >
                    Clear all
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-lg bg-yellow-400 px-4 py-3 text-sm font-semibold text-black hover:bg-yellow-300"
                  >
                    Show {resultCount}{' '}
                    {resultCount === 1 ? 'result' : 'results'}
                  </button>
                </div>
              </div>
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition.Root>
  );
}
