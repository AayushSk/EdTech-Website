import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"

import { getInstructorData } from "../../../services/profileAPI"

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

const InstructorDashboard = () => {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const loadDashboard = async () => {
      setLoading(true)
      setError("")

      try {
        const instructorCourses = await getInstructorData(controller.signal)
        if (active) setCourses(instructorCourses)
      } catch (loadError) {
        if (active && !controller.signal.aborted) {
          setError(loadError?.message || "Could not load instructor dashboard.")
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()
    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  const summary = useMemo(
    () =>
      courses.reduce(
        (totals, course) => ({
          enrollments: totals.enrollments + (Number(course.totalStudents) || 0),
          estimatedRevenue:
            totals.estimatedRevenue + (Number(course.totalRevenue) || 0),
        }),
        { enrollments: 0, estimatedRevenue: 0 }
      ),
    [courses]
  )

  return (
    <section className="text-richblack-5">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-yellow-50">
            Instructor workspace
          </p>
          <h1 className="mt-2 text-3xl font-semibold">Instructor Dashboard</h1>
          <p className="mt-2 text-richblack-300">
            Review your course activity and learner enrollments.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/dashboard/my-courses"
            className="rounded-md border border-richblack-600 px-4 py-2 text-sm font-medium transition-colors hover:border-richblack-300"
          >
            My Courses
          </Link>
          <Link
            to="/dashboard/add-course"
            className="rounded-md bg-yellow-50 px-4 py-2 text-sm font-semibold text-richblack-900 transition-colors hover:bg-yellow-100"
          >
            Add Course
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid min-h-56 place-items-center" role="status">
          <div className="spinner" aria-label="Loading instructor dashboard" />
        </div>
      ) : error ? (
        <div className="mt-8 rounded-xl border border-richblack-700 bg-richblack-800 p-6 text-center">
          <p className="text-richblack-200">{error}</p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-4 rounded-md bg-yellow-50 px-4 py-2 text-sm font-semibold text-richblack-900 hover:bg-yellow-100"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <SummaryCard label="Total courses" value={courses.length} />
            <SummaryCard label="Total enrollments" value={summary.enrollments} />
            <SummaryCard
              label="Estimated revenue"
              value={currencyFormatter.format(summary.estimatedRevenue)}
              detail="Based on course price and enrollments"
            />
          </div>

          <div className="mt-10">
            <h2 className="text-xl font-semibold">Course performance</h2>
            {courses.length ? (
              <div className="mt-4 space-y-3">
                {courses.map((course) => (
                  <article
                    key={course._id}
                    className="flex flex-col gap-4 rounded-xl border border-richblack-700 bg-richblack-800 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">
                        {course.courseName || "Untitled course"}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm text-richblack-300">
                        {course.courseDescription || "No course description"}
                      </p>
                    </div>
                    <div className="grid shrink-0 grid-cols-2 gap-6 text-sm sm:min-w-64">
                      <div>
                        <p className="text-richblack-400">Enrollments</p>
                        <p className="mt-1 font-semibold">
                          {Number(course.totalStudents) || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-richblack-400">Est. revenue</p>
                        <p className="mt-1 font-semibold">
                          {currencyFormatter.format(
                            Number(course.totalRevenue) || 0
                          )}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-richblack-700 bg-richblack-800 p-8 text-center">
                <p className="text-richblack-300">
                  You haven&apos;t created any courses yet.
                </p>
                <Link
                  to="/dashboard/add-course"
                  className="mt-4 inline-flex rounded-md bg-yellow-50 px-4 py-2 text-sm font-semibold text-richblack-900 hover:bg-yellow-100"
                >
                  Create your first course
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}

const SummaryCard = ({ label, value, detail }) => (
  <div className="rounded-xl border border-richblack-700 bg-richblack-800 p-5">
    <p className="text-sm text-richblack-300">{label}</p>
    <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    {detail && <p className="mt-1 text-xs text-richblack-400">{detail}</p>}
  </div>
)

export default InstructorDashboard
