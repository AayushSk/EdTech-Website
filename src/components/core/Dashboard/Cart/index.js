import { useSelector } from "react-redux"
import { Link } from "react-router-dom"
import { HiOutlineShoppingCart } from "react-icons/hi"

import RenderCartCourses from "./RenderCartCourses"
import RenderTotalAmount from "./RenderTotalAmount"

export default function Cart() {
  const { cart, totalItems } = useSelector((state) => state.cart)
  const hasItems = cart.length > 0

  return (
    <main className="w-full text-richblack-5">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-richblack-700 pb-5">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-yellow-50">
            Your learning
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">Shopping cart</h1>
        </div>
        <p className="text-sm text-richblack-200" aria-live="polite">
          {totalItems} {totalItems === 1 ? "course" : "courses"}
        </p>
      </header>
      {hasItems ? (
        <div className="flex flex-col items-start gap-6 lg:flex-row lg:gap-8">
          <RenderCartCourses />
          <RenderTotalAmount />
        </div>
      ) : (
        <section className="grid min-h-72 place-items-center rounded-xl border border-dashed border-richblack-600 bg-richblack-800/60 px-6 py-12 text-center">
          <div className="max-w-md">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-richblack-700 text-3xl text-yellow-50">
              <HiOutlineShoppingCart aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-semibold text-white">Your cart is empty</h2>
            <p className="mt-2 text-sm leading-6 text-richblack-200">
              Browse the catalog and add a course when you find one you like.
            </p>
            <Link
              to="/catalog"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-md bg-yellow-50 px-5 py-2 font-semibold text-richblack-900 transition-colors hover:bg-yellow-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50"
            >
              Explore courses
            </Link>
          </div>
        </section>
      )}
    </main>
  )
}