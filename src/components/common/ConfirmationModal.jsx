export default function ConfirmationModal({ modalData }) {
  return (
    <div className="fixed inset-0 z-[10000] grid place-items-center bg-richblack-900/80 p-4 backdrop-blur-sm">
      <section
        aria-labelledby="confirmation-modal-title"
        aria-modal="true"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-xl border border-richblack-600 bg-richblack-800 p-5 text-richblack-5 shadow-2xl sm:p-7"
        role="alertdialog"
      >
        <h2 id="confirmation-modal-title" className="break-words text-lg font-semibold text-white sm:text-xl">
          {modalData.text1}
        </h2>
        <p className="mt-3 leading-6 text-richblack-200">{modalData.text2}</p>
        <div className="mt-7 flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button
            type="button"
            onClick={modalData?.btn2Handler}
            className="min-h-11 w-full rounded-md border border-richblack-500 px-5 py-2 font-semibold text-richblack-50 transition-colors hover:bg-richblack-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50 sm:w-auto"
          >
            {modalData?.btn2Text}
          </button>
          <button
            type="button"
            onClick={modalData?.btn1Handler}
            className="min-h-11 w-full rounded-md bg-yellow-50 px-5 py-2 font-semibold text-richblack-900 transition-colors hover:bg-yellow-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50 sm:w-auto"
          >
            {modalData?.btn1Text}
          </button>
        </div>
      </section>
    </div>
  )
}