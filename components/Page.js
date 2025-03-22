export default function Pagination({ currentPage, totalPages, onPageChange }) {
  return (
    // <!-- ====== Pagination Section Start -->
    <div
      class="bg-white py-10 text-center dark:bg-dark"
      data-id="e11006d7-f425-40bc-9"
    >
      <div data-id="63c73199-891a-4b12-b">
        <ul
          class="mx-auto flex w-full max-w-[415px] items-center justify-between selected selected"
          data-id="fb09d530-a3c5-4804-b"
        >
          <li data-id="47ad837e-d3d7-43ed-a">
            <button
              class="inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-base font-medium text-dark hover:bg-gray-2 dark:text-white dark:hover:bg-white/5 disabled:opacity-50"
              data-id="5c868e69-9045-439c-a"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <span
                content-id="a246c17f-fda3-4c50-8"
                data-id="b8ab5a17-75d7-4935-9"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 17 17"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  data-id="9087820c-4983-4f8a-8"
                >
                  <path
                    d="M11.325 14.825C11.175 14.825 11.025 14.775 10.925 14.65L5.27495 8.90002C5.04995 8.67502 5.04995 8.32503 5.27495 8.10002L10.925 2.35002C11.15 2.12502 11.5 2.12502 11.725 2.35002C11.95 2.57502 11.95 2.92502 11.725 3.15002L6.47495 8.50003L11.75 13.85C11.975 14.075 11.975 14.425 11.75 14.65C11.6 14.75 11.475 14.825 11.325 14.825Z"
                    fill="currentColor"
                    content-id="b7867c93-c234-46f7-a"
                    data-id="9862a93b-afd5-483f-9"
                  ></path>
                </svg>
              </span>
              <span
                class="max-sm:hidden"
                content-id="298fa840-5f1b-414d-9"
                data-id="1e57ee22-2b98-48ff-b"
              >
                {' '}
                Previous{' '}
              </span>
            </button>
          </li>
          <p
            class="text-base font-medium text-dark dark:text-white"
            content-id="246703c8-06af-4c2d-a"
            data-id="ad7f8bf8-adff-4bad-b"
          >
            Page {currentPage} of {totalPages}
          </p>
          <li data-id="dfcc9090-3019-402b-8">
            <button
              class="inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-base font-medium text-dark hover:bg-gray-2 dark:text-white dark:hover:bg-white/5 disabled:opacity-50"
              data-id="44745209-af66-4e7f-b"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <span
                class="max-sm:hidden"
                content-id="523c79ff-1c53-4e0d-b"
                data-id="a613340b-8934-4be8-8"
              >
                {' '}
                Next{' '}
              </span>
              <span
                content-id="bc16826e-fae6-47b5-a"
                data-id="2cfab523-3296-4e83-9"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 17 17"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  data-id="b423e457-e734-4527-b"
                >
                  <path
                    d="M5.67495 14.825C5.52495 14.825 5.39995 14.775 5.27495 14.675C5.04995 14.45 5.04995 14.1 5.27495 13.875L10.525 8.50003L5.27495 3.15002C5.04995 2.92502 5.04995 2.57502 5.27495 2.35002C5.49995 2.12502 5.84995 2.12502 6.07495 2.35002L11.725 8.10002C11.95 8.32503 11.95 8.67502 11.725 8.90002L6.07495 14.65C5.97495 14.75 5.82495 14.825 5.67495 14.825Z"
                    fill="currentCOlor"
                    content-id="a2c3bb91-22d4-4906-8"
                    data-id="b36e2a31-4a51-4a7b-9"
                  ></path>
                </svg>
              </span>
            </button>
          </li>
        </ul>
      </div>
    </div>
    // <!-- ====== Pagination Section End -->
  );
}
