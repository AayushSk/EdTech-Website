import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"

import { getFullDetailsOfCourse, markLectureAsComplete } from "../services/courseDetailsAPI"

const getPlayerPath = (courseId, sectionId, subSectionId) =>
  `/view-course/${courseId}/section/${sectionId}/sub-section/${subSectionId}`

export default function CoursePlayer() {
  const { courseId, sectionId, subSectionId } = useParams()
  const navigate = useNavigate()
  const [courseData, setCourseData] = useState(null)
  const [completedVideos, setCompletedVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [markingComplete, setMarkingComplete] = useState(false)
  const [videoErrorId, setVideoErrorId] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    const loadCourse = async () => {
      setLoading(true)
      setError("")

      try {
        const result = await getFullDetailsOfCourse(courseId)
        if (!isCurrentRequest) return

        if (!result?.courseDetails) {
          setCourseData(null)
          setError(result?.message || "Could not load this course.")
          return
        }

        setCourseData(result)
        setCompletedVideos(
          (result.completedVideos || [])
            .filter((videoId) => videoId && videoId !== "none")
            .map(String)
        )
      } catch (loadError) {
        if (isCurrentRequest) {
          setCourseData(null)
          setError(loadError.message || "Could not load this course.")
        }
      } finally {
        if (isCurrentRequest) setLoading(false)
      }
    }

    loadCourse()
    return () => {
      isCurrentRequest = false
    }
  }, [courseId])

  const sections = useMemo(
    () => (courseData?.courseDetails?.courseContent || []).filter(Boolean),
    [courseData]
  )
  const lessons = useMemo(
    () =>
      sections.flatMap((section) =>
        (section?.subSection || [])
          .filter(Boolean)
          .map((lesson) => ({ section, lesson }))
      ),
    [sections]
  )

  const activeLessonIndex = lessons.findIndex(
    ({ section, lesson }) =>
      String(section._id) === sectionId && String(lesson._id) === subSectionId
  )
  const activeLessonEntry = activeLessonIndex >= 0 ? lessons[activeLessonIndex] : null
  const completedVideoIds = useMemo(() => new Set(completedVideos), [completedVideos])
  const completedLessons = lessons.filter(({ lesson }) =>
    completedVideoIds.has(String(lesson._id))
  ).length
  const progressPercentage = lessons.length
    ? Math.round((completedLessons / lessons.length) * 100)
    : 0

  useEffect(() => {
    if (loading || !courseData || !lessons.length || activeLessonEntry) return

    const firstLesson = lessons[0]
    navigate(
      getPlayerPath(courseId, firstLesson.section._id, firstLesson.lesson._id),
      { replace: true }
    )
  }, [activeLessonEntry, courseData, courseId, loading, lessons, navigate])

  const navigateToLesson = (entry) => {
    navigate(getPlayerPath(courseId, entry.section._id, entry.lesson._id))
  }

  const markCurrentLessonComplete = async () => {
    if (!activeLessonEntry || markingComplete) return
    const activeLessonId = String(activeLessonEntry.lesson._id)
    if (completedVideoIds.has(activeLessonId)) return

    setMarkingComplete(true)
    try {
      const succeeded = await markLectureAsComplete({
        courseId,
        subSectionId: activeLessonId,
      })
      if (succeeded) {
        setCompletedVideos((currentIds) => [...new Set([...currentIds, activeLessonId])])
      }
    } finally {
      setMarkingComplete(false)
    }
  }

  if (loading) {
    return (
      <main className="grid min-h-[calc(100vh-3.5rem)] place-items-center text-richblack-5">
        <div className="spinner" role="status" aria-label="Loading course" />
      </main>
    )
  }

  if (error || !courseData) {
    return (
      <main className="mx-auto grid min-h-[60vh] max-w-3xl place-content-center gap-4 px-6 text-center text-richblack-5">
        <h1 className="text-2xl font-semibold">Unable to open this course</h1>
        <p className="text-richblack-200">{error || "Course details are unavailable."}</p>
        <Link className="text-yellow-50 underline" to="/dashboard/enrolled-courses">
          Return to enrolled courses
        </Link>
      </main>
    )
  }

  if (!lessons.length) {
    return (
      <main className="mx-auto grid min-h-[60vh] max-w-3xl place-content-center gap-4 px-6 text-center text-richblack-5">
        <h1 className="text-2xl font-semibold">{courseData.courseDetails.courseName}</h1>
        <p className="text-richblack-200">Lessons are not available in this course yet.</p>
        <Link className="text-yellow-50 underline" to="/dashboard/enrolled-courses">
          Return to enrolled courses
        </Link>
      </main>
    )
  }

  if (!activeLessonEntry) {
    return (
      <main className="grid min-h-[60vh] place-items-center text-richblack-5" role="status">
        Opening the first lesson...
      </main>
    )
  }

  const { lesson: activeLesson } = activeLessonEntry
  const isLessonComplete = completedVideoIds.has(String(activeLesson._id))
  const previousLesson = lessons[activeLessonIndex - 1]
  const nextLesson = lessons[activeLessonIndex + 1]

  return (
    <main className="min-h-[calc(100vh-3.5rem)] bg-richblack-900 px-4 py-6 text-richblack-5 md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard/enrolled-courses"
              className="mb-2 inline-block text-sm text-yellow-50 hover:underline"
            >
              Back to My Courses
            </Link>
            <h1 className="text-2xl font-semibold">
              {courseData.courseDetails.courseName}
            </h1>
            <p className="mt-1 text-sm text-richblack-200">
              Total duration: {courseData.totalDuration || "-"}
            </p>
          </div>
          <div className="min-w-52">
            <p className="mb-2 text-sm">Course progress: {progressPercentage}%</p>
            <div
              className="h-2 overflow-hidden rounded-full bg-richblack-700"
              role="progressbar"
              aria-label="Course progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercentage}
            >
              <div
                className="h-full bg-yellow-50 transition-all"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="min-w-0">
            <div className="overflow-hidden rounded-lg bg-richblack-800">
              {activeLesson.videoUrl ? (
                videoErrorId === String(activeLesson._id) ? (
                  <div
                    className="grid aspect-video place-items-center px-6 text-center text-richblack-200"
                    role="alert"
                  >
                    This video could not be loaded.
                  </div>
                ) : (
                  <video
                    key={activeLesson._id}
                    className="aspect-video w-full bg-black"
                    src={activeLesson.videoUrl}
                    controls
                    aria-label="Course lesson video"
                    onError={() => setVideoErrorId(String(activeLesson._id))}
                  >
                    Your browser does not support video playback.
                  </video>
                )
              ) : (
                <div className="grid aspect-video place-items-center px-6 text-center text-richblack-200">
                  Video is not available for this lesson yet.
                </div>
              )}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-richblack-300">
                  {activeLessonEntry.section.sectionName}
                </p>
                <h2 className="mt-1 text-xl font-semibold">{activeLesson.title}</h2>
                {activeLesson.description && (
                  <p className="mt-2 text-richblack-200">{activeLesson.description}</p>
                )}
              </div>
              <button
                type="button"
                className="rounded-md bg-yellow-50 px-4 py-2 font-semibold text-richblack-900 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isLessonComplete || markingComplete}
                onClick={markCurrentLessonComplete}
              >
                {isLessonComplete
                  ? "Completed"
                  : markingComplete
                    ? "Saving..."
                    : "Mark lesson complete"}
              </button>
            </div>
            <div className="mt-6 flex justify-between gap-4">
              <button
                type="button"
                className="rounded-md border border-richblack-600 px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!previousLesson}
                onClick={() => previousLesson && navigateToLesson(previousLesson)}
              >
                Previous lesson
              </button>
              <button
                type="button"
                className="rounded-md border border-richblack-600 px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!nextLesson}
                onClick={() => nextLesson && navigateToLesson(nextLesson)}
              >
                Next lesson
              </button>
            </div>
          </section>

          <aside className="overflow-hidden rounded-lg border border-richblack-700 bg-richblack-800">
            <h2 className="border-b border-richblack-700 px-4 py-4 text-lg font-semibold">
              Course content
            </h2>
            <div className="max-h-[70vh] overflow-y-auto">
              {sections.map((section) => (
                <section key={section._id} className="border-b border-richblack-700 last:border-0">
                  <h3 className="px-4 py-3 font-medium">{section.sectionName}</h3>
                  {(section.subSection || []).filter(Boolean).map((lesson) => {
                    const isSelected = String(lesson._id) === String(activeLesson._id)
                    const isComplete = completedVideoIds.has(String(lesson._id))

                    return (
                      <button
                        key={lesson._id}
                        type="button"
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm hover:bg-richblack-700 ${
                          isSelected ? "bg-richblack-700 text-yellow-50" : "text-richblack-100"
                        }`}
                        aria-current={isSelected ? "page" : undefined}
                        onClick={() =>
                          navigateToLesson({ section, lesson })
                        }
                      >
                        <span>{lesson.title}</span>
                        {isComplete && (
                          <span className="shrink-0 text-xs text-caribbeangreen-100">
                            Completed
                          </span>
                        )}
                      </button>
                    )
                  })}
                </section>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
