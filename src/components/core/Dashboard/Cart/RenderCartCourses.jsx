import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { AiFillStar } from 'react-icons/ai'
import { RiDeleteBin6Line } from 'react-icons/ri'
import { removeFromCart } from '../../../../slices/cartSlice'

const RenderCartCourses = () => {
    const { cart } = useSelector((state) => state.cart)
    const dispatch = useDispatch()

    return (
        <div className="w-full min-w-0 flex-1 space-y-4">
            {cart.map((course, index) => {
                const reviews = Array.isArray(course?.ratingAndReviews)
                    ? course.ratingAndReviews
                    : []
                const ratings = reviews
                    .map((review) => Number(review?.rating))
                    .filter((rating) => Number.isFinite(rating) && rating > 0)
                const averageRating = ratings.length
                    ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
                    : null
                const courseId = course?._id

                return (
                    <article
                        key={courseId || index}
                        className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-richblack-700 bg-richblack-800 shadow-sm transition-colors hover:border-richblack-500 sm:flex-row"
                    >
                        {course?.thumbnail ? (
                            <img
                                src={course.thumbnail}
                                alt={`${course.courseName || "Course"} thumbnail`}
                                className="h-48 w-full shrink-0 object-cover sm:h-auto sm:w-44 lg:w-52"
                            />
                        ) : (
                            <div
                                aria-label="Course thumbnail unavailable"
                                className="grid h-40 w-full shrink-0 place-items-center bg-richblack-700 text-sm text-richblack-300 sm:h-auto sm:w-44 lg:w-52"
                            >
                                No preview image
                            </div>
                        )}
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-5 p-4 sm:p-5">
                            <div>
                                {course?.category?.name && (
                                    <p className="text-xs font-medium uppercase tracking-wider text-yellow-50">
                                        {course.category.name}
                                    </p>
                                )}
                                {courseId ? (
                                    <Link
                                        to={`/courses/${courseId}`}
                                        className="mt-2 inline-block text-lg font-semibold leading-snug text-white transition-colors hover:text-yellow-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50"
                                    >
                                        {course?.courseName || "Untitled course"}
                                    </Link>
                                ) : (
                                    <h2 className="mt-2 text-lg font-semibold leading-snug text-white">
                                        {course?.courseName || "Untitled course"}
                                    </h2>
                                )}
                                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                                    {averageRating !== null ? (
                                        <>
                                            <span className="font-semibold text-yellow-50">
                                                {averageRating.toFixed(1)}
                                            </span>
                                            <span className="flex items-center gap-0.5 text-yellow-50" aria-label={`${averageRating.toFixed(1)} out of 5 stars`}>
                                                {Array.from({ length: 5 }, (_, starIndex) => (
                                                    <AiFillStar
                                                        key={starIndex}
                                                        aria-hidden="true"
                                                        className={starIndex < Math.round(averageRating) ? "" : "text-richblack-500"}
                                                    />
                                                ))}
                                            </span>
                                        </>
                                    ) : (
                                        <span className="text-richblack-300">Not rated yet</span>
                                    )}
                                    <span className="text-richblack-300">
                                        {reviews.length} {reviews.length === 1 ? "Review" : "Reviews"}
                                    </span>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-richblack-700 pt-4">
                                <button
                                    type="button"
                                    onClick={() => dispatch(removeFromCart(courseId))}
                                    disabled={!courseId}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-pink-100 transition-colors hover:bg-pink-100/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-100 disabled:cursor-not-allowed disabled:opacity-50"
                                    aria-label={`Remove ${course?.courseName || "course"} from cart`}
                                >
                                    <RiDeleteBin6Line aria-hidden="true" />
                                    Remove
                                </button>
                                <p className="text-xl font-semibold text-white">
                                    ₹{(Number(course?.price) || 0).toLocaleString("en-IN")}
                                </p>
                            </div>
                        </div>
                    </article>
                )
            })}
        </div>
    )
}

export default RenderCartCourses