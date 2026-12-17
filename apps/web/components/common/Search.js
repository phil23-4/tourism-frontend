const SearchForm = () => {
    const handleSubmit = (e) => {
        e.preventDefault();
        throw new Error(
            "A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you're trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault()."
        );
    };

    return (
        <form
            className="top-0 sticky lg:top-[14px] z-50 mx-auto w-fit group-has-[#properties-list-or-map[data-display='map']]/body:fixed group-has-[#properties-list-or-map[data-display='map']]/body:left-1/2 group-has-[#properties-list-or-map[data-display='map']]/body:-translate-x-1/2"
            onSubmit={handleSubmit}
        >
            <search
                className="flex items-center place-items-center w-fit rounded-xl z-50 relative animate-shadow-pulse
            after:content-[' '] after:opacity-0 after:absolute after:top-0 after:translate-x-full after:w-0
            after:h-16 after:z-1 after:animate-shine after:bg-[linear-gradient(to_right,_rgba(255,255,255,0)_0%,
            rgba(255,255,255,0.8)_50%,rgba(128,186,232,0)_99%,rgba(125,185,232,0)_100%)]"
            >
                {/* Location Input */}
                <div data-dropdown-open="false" className="relative isolate">
                    <div className="group w-full flex rounded-s-xl gap-3 items-center pl-5 text-sm text-white hover:bg-secondary
              group-[&[data-fixed='true']]/body:pl-3 group-[&[data-thin='true']]/bar:pl-3
              group-[&[data-fixed='true']]/body:gap-2 group-[&[data-thin='true']]/bar:gap-2
              group-[&[data-fixed='true']]/body:rounded-s-lg group-[&[data-thin='true']]/bar:rounded-s-lg
              border border-default py-0.5 bg-black"
                    >
                        <svg
                            className="relative shrink-0 top-0 w-5 h-5 text-content-subtle transition-transform duration-300
                  group-[&[data-fixed='true']]/body:scale-[0.80] group-[&[data-thin='true']]/bar:scale-[0.80]"
                            fill="currentColor"
                            stroke="currentColor"
                            viewBox="0 0 100 100"
                        >
                            <use href="/assets/wos.svg?v=2d7fdcb01f#wos-globe" />
                        </svg>
                        <label className="relative group translate-y-2 transition-transform duration-300
                lg:group-has-[:focus]:translate-y-0 lg:group-[&[data-fixed='true']]/body:translate-y-0
                lg:group-[&[data-thin='true']]/bar:translate-y-0 flex"
                        >
                            <input
                                autoComplete="off"
                                className="relative -top-px cursor-pointer truncate border-none bg-transparent flex-1
                    placeholder:text-white focus:placeholder:text-w-4004 pl-0 text-sm max-h-16 w-[121px] h-[58px]
                    transition-all duration-300 group-[&[data-fixed='true']]/body:!h-[30px]
                    group-[&[data-thin='true']]/bar:!h-[30px] group-[&[data-fixed='true']]/body:w-[78px]
                    group-[&[data-thin='true']]/bar:w-[78px] pr-2 lg:pr-5 placeholder-shown:pr-0"
                                placeholder="Wherever"
                                type="search"
                                name="search-location"
                            />
                            <style>{`
                  input[name="search-location"]::-webkit-search-cancel-button {
                    display: none;
                  }
                `}</style>
                            <span className="text-xs text-content-muted absolute top-0 left-0 transition-opacity duration-300
                  group-has-[:focus]:opacity-0 group-[&[data-fixed='true']]/body:opacity-0
                  group-[&[data-thin='true']]/bar:opacity-0"
                            >
                                Location
                            </span>
                        </label>
                    </div>
                </div>

                {/* Date Picker */}
                <div data-dropdown-open="false" className="relative isolate">
                    <button
                        type="button"
                        className="group/dropdown-button w-full h-16 pl-[20px] py-3.5 pr-[60px] flex items-center gap-3
                text-sm whitespace-nowrap hover:bg-secondary transition-all duration-300
                group-[&[data-fixed='true']]/body:py-2 group-[&[data-fixed='true']]/body:h-9
                group-[&[data-thin='true']]/bar:py-2 group-[&[data-thin='true']]/bar:h-9
                group-[&[data-fixed='true']]/body:pl-3 group-[&[data-thin='true']]/bar:pl-3
                group-[&[data-fixed='true']]/body:pr-3.5 group-[&[data-thin='true']]/bar:pr-3.5
                group-[&[data-fixed='true']]/body:gap-2 group-[&[data-thin='true']]/bar:gap-2 !py-2
                border-y border-default bg-black"
                        data-open="false"
                    >
                        <svg
                            className="relative shrink-0 w-5 h-5 text-content-subtle top-0 lg:transition-transform
                  lg:duration-300 lg:group-[&[data-fixed='true']]/body:scale-[0.80]
                  lg:group-[&[data-thin='true']]/bar:scale-[0.80]"
                            fill="currentColor"
                            stroke="currentColor"
                            viewBox="0 0 100 100"
                        >
                            <use href="/assets/icon.svg?v=2d7fdcb01f#icon-calendar-days" />
                        </svg>
                        <label className="relative flex flex-col text-left transition-transform duration-300
                lg:group-[&[data-open='true']]/dropdown-button:-translate-y-2
                lg:group-[&[data-fixed='true']]/body:-translate-y-2
                lg:group-[&[data-thin='true']]/bar:-translate-y-2"
                        >
                            <span className="hidden lg:block text-xs text-content-muted transition-opacity duration-300
                  group-[&[data-open='true']]/dropdown-button:opacity-0
                  group-[&[data-fixed='true']]/body:opacity-0
                  group-[&[data-thin='true']]/bar:opacity-0"
                            >
                                Dates
                            </span>
                            <span>Whenever</span>
                        </label>
                    </button>
                </div>

                {/* Guests Selector */}
                <div className="relative flex items-center">
                    <div
                        role="button"
                        className="rounded-e-xl border border-default group-[&[data-fixed='true']]/body:rounded-e-lg
                group-[&[data-thin='true']]/bar:rounded-e-lg group/dropdown-button w-full h-16 pl-[20px] py-3.5
                pr-[60px] flex items-center gap-3 text-sm whitespace-nowrap hover:bg-secondary transition-all
                duration-300 group-[&[data-fixed='true']]/body:py-2 group-[&[data-fixed='true']]/body:h-9
                group-[&[data-thin='true']]/bar:py-2 group-[&[data-thin='true']]/bar:h-9
                group-[&[data-fixed='true']]/body:pl-3 group-[&[data-thin='true']]/bar:pl-3
                group-[&[data-fixed='true']]/body:pr-3.5 group-[&[data-thin='true']]/bar:pr-3.5
                group-[&[data-fixed='true']]/body:gap-2 group-[&[data-thin='true']]/bar:gap-2 bg-black"
                        data-open="false"
                    >
                        <div className="whitespace-nowrap gap-0">
                            <div className="flex items-center justify-between gap-3 group-[&[data-fixed='true']]/body:gap-2
                  group-[&[data-thin='true']]/bar:gap-2"
                            >
                                <svg
                                    className="relative shrink-0 top-0 text-content-subtle w-5 h-5 transition-transform duration-300
                      group-[&[data-fixed='true']]/body:scale-[0.80]
                      group-[&[data-thin='true']]/bar:scale-[0.80]"
                                    fill="currentColor"
                                    stroke="currentColor"
                                    viewBox="0 0 100 100"
                                >
                                    <use href="/assets/icon.svg?v=2d7fdcb01f#icon-group-users" />
                                </svg>
                                <label className="relative flex flex-col text-left transition-transform duration-300
                    group-[&[data-open='true']]/dropdown-button:-translate-y-2
                    group-[&[data-fixed='true']]/body:-translate-y-2
                    group-[&[data-thin='true']]/bar:-translate-y-2 cursor-pointer"
                                >
                                    <span className="text-xs text-content-muted transition-opacity duration-300
                      group-[&[data-open='true']]/dropdown-button:opacity-0
                      group-[&[data-fixed='true']]/body:opacity-0
                      group-[&[data-thin='true']]/bar:opacity-0"
                                    >
                                        Guests
                                    </span>
                                    <span>Whoever</span>
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Search Button */}
                    <div className="w-0 relative translate-x-[-3rem] transition-transform duration-300
              group-[&[data-fixed='true']]/body:!-translate-x-8 group-[&[data-thin='true']]/bar:!-translate-x-8"
                    >
                        <button
                            type="submit"
                            className="group/button flex-none w-8 h-8 grid place-items-center bg-default border
                  border-strong rounded-md aspect-square group-has-[input:placeholder-shown]:bg-w-8002
                  hover:!bg-white/90 lg:group-[&[data-fixed='true']]/body:scale-90
                  lg:group-[&[data-fixed='true']]/body:w-7 lg:group-[&[data-fixed='true']]/body:h-7
                  lg:group-[&[data-thin='true']]/bar:scale-90 lg:group-[&[data-thin='true']]/bar:w-7
                  lg:group-[&[data-thin='true']]/bar:h-7 lg:animate-fade-in-after-shine disabled:!bg-w-8002
                  active:!scale-95 lg:group-[&[data-fixed='true']]/body:active:!scale-[.85]
                  lg:group-[&[data-thin='true']]/bar:active:!scale-[.85] z-50 focus:!bg-white
                  transition-colors duration-300"
                            aria-label="Search"
                        >
                            <svg
                                className="relative shrink-0 w-5 h-5 text-content-subtle top-0 transition-colors duration-300
                    group-has-[input:placeholder-shown]:text-w-50035 group-disabled/button:!text-w-4004
                    group-hover/button:!text-black group-focus/button:!text-black"
                                fill="currentColor"
                                stroke="currentColor"
                                viewBox="0 0 100 100"
                            >
                                <use href="/assets/icon.svg?v=2d7fdcb01f#icon-search" />
                            </svg>
                        </button>
                    </div>
                </div>
            </search>
        </form>
    );
};

export default SearchForm;