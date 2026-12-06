import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { AiFillStar, AiOutlinePlayCircle } from "react-icons/ai"

import { apiConnector } from "../../../services/apiconnector"
import { courseEndpoints } from "../../../services/apis"

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

export default function MostPopularCourses() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    const loadPopularCourses = async () => {
      setLoading(true)
      setError("")

      try {
        const response = await apiConnector(
          "GET",
          courseEndpoints.GET_MOST_POPULAR_COURSES_API,
          null,
          null,
          null,
          controller.signal
        )

        if (!response?.data?.success || !Array.isArray(response.data.data)) {
          throw new Error(response?.data?.message || "Could not load popular courses.")
        }

        setCourses(response.data.data.slice(0, 5))
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setCourses([])
          setError(
            loadError?.response?.data?.message ||
              loadError?.message ||
              "Could not load popular courses."
          )
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadPopularCourses()
    return () => controller.abort()
  }, [retryCount])

  return (
    <section
      aria-labelledby="most-popular-courses-heading"
      className="mx-auto mt-16 w-11/12 max-w-maxContent py-14 sm:py-16"
      aria-busy={loading}
    >
      <div className="mb-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-yellow-50">
          Learner favorites
        </p>
        <h2
          id="most-popular-courses-heading"
          className="mt-2 text-3xl font-bold text-white sm:text-4xl"
        >
          Most Popular Courses
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-richblack-300">
          Explore courses learners are choosing most often.
        </p>
      </div>

      {loading ? (
        <div className="grid min-h-48 place-items-center" role="status">
          <div className="spinner" aria-label="Loading popular courses" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-richblack-700 bg-richblack-800 p-8 text-center">
          <p className="text-richblack-200">{error}</p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-4 rounded-md bg-yellow-50 px-5 py-2 font-semibold text-richblack-900 transition-colors hover:bg-yellow-100"
          >
            Try again
          </button>
        </div>
      ) : courses.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {courses.map((course, index) => {
            const ratings = (course.ratingAndReviews || [])
              .map((review) => Number(review?.rating))
              .filter((rating) => Number.isFinite(rating) && rating > 0)
            const averageRating = ratings.length
              ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
              : null
            const instructorName = [
              course.instructor?.firstName,
              course.instructor?.lastName,
            ]
              .filter(Boolean)
              .join(" ")

            return (
              <article
                key={course._id}
                className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-richblack-700 bg-richblack-800 transition-transform hover:-translate-y-1"
              >
                {course.thumbnail ? (
                  <img
                    src={course.thumbnail}
                    alt={`${course.courseName} thumbnail`}
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <div className="grid h-40 place-items-center bg-richblack-700 text-4xl text-yellow-50">
                    <AiOutlinePlayCircle aria-hidden="true" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-yellow-50/10 px-2.5 py-1 text-xs font-medium text-yellow-50">
                      #{index + 1} popular
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-yellow-50">
                      {currencyFormatter.format(Number(course.price) || 0)}
                    </span>
                  </div>
                  {course.category?.name && (
                    <p className="mt-3 text-xs font-medium uppercase tracking-wide text-richblack-300">
                      {course.category.name}
                    </p>
                  )}
                  <h3 className="mt-1 line-clamp-2 min-h-12 text-lg font-semibold text-white">
                    {course.courseName}
                  </h3>
                  {instructorName && (
                    <p className="mt-2 truncate text-sm text-richblack-300">
                      By {instructorName}
                    </p>
                  )}
                  <div className="mt-3 flex items-center gap-2 text-sm">
                    {averageRating !== null ? (
                      <>
                        <AiFillStar className="text-yellow-50" aria-hidden="true" />
                        <span className="font-medium text-yellow-50">
                          {averageRating.toFixed(1)}
                        </span>
                        <span className="text-richblack-400">
                          ({ratings.length} {ratings.length === 1 ? "rating" : "ratings"})
                        </span>
                      </>
                    ) : (
                      <span className="text-richblack-400">Not rated yet</span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-richblack-400">
                    {course.popularityCount || 0}{" "}
                    {course.popularityCount === 1 ? "learner" : "learners"}
                  </p>
                  <Link
                    to={`/courses/${course._id}`}
                    className="mt-5 inline-flex min-h-10 items-center justify-center rounded-md bg-yellow-50 px-4 py-2 text-sm font-semibold text-richblack-900 transition-colors hover:bg-yellow-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-50"
                  >
                    View course
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-richblack-700 bg-richblack-800 p-8 text-center text-richblack-300">
          Popular courses will appear here as learners enroll.
        </p>
      )}
    </section>
  )
}
