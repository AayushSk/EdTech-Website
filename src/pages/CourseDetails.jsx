import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AiOutlineArrowLeft, AiOutlineCheck, AiOutlineClockCircle, AiOutlinePlayCircle } from 'react-icons/ai';
import { addToCart } from '../slices/cartSlice';
import { buyCourse } from '../services/studentFeaturesAPI';
import { fetchCourseDetails } from '../services/courseDetailsAPI';
import { ACCOUNT_TYPE } from '../utils/constants';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const getId = (value) => String(value?._id ?? value ?? '');

const includesId = (items, id) =>
  Array.isArray(items) && items.some((item) => getId(item) === getId(id));

const formatDuration = (duration) => {
  const seconds = Number.parseInt(duration, 10);
  if (!Number.isFinite(seconds)) return duration || '';
  return `${Math.ceil(seconds / 60)} min`;
};

const toCartCourse = (course) => ({
  _id: course._id,
  courseName: course.courseName,
  price: Number(course.price) || 0,
  thumbnail: course.thumbnail,
  category: course.category
    ? { _id: course.category._id, name: course.category.name }
    : null,
  ratingAndReviews: (course.ratingAndReviews || []).map(({ _id }) => ({ _id })),
});

const CourseDetails = () => {
  const { courseId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.profile);
  const { isAuthenticated, isSessionChecked } = useSelector((state) => state.auth);
  const { cart } = useSelector((state) => state.cart);

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    let active = true;

    const loadCourse = async () => {
      setLoading(true);
      setErrorMessage('');
      setCourse(null);

      try {
        const response = await fetchCourseDetails(courseId);
        const courseData = response?.data?.[0];

        if (!response?.success || !courseData) {
          throw new Error(response?.message || 'This course could not be found.');
        }

        if (active) setCourse(courseData);
      } catch (error) {
        if (active) {
          setErrorMessage(error?.message || 'Could not load this course. Please try again.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCourse();
    return () => {
      active = false;
    };
  }, [courseId, retryCount]);

  const reviews = useMemo(
    () => (Array.isArray(course?.ratingAndReviews) ? course.ratingAndReviews : []),
    [course]
  );
  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + Number(review.rating || 0), 0) / reviews.length
    : 0;
  const isStudent = user?.accountType === ACCOUNT_TYPE.STUDENT;
  const isEnrolled =
    isStudent &&
    (includesId(user?.courses, course?._id) ||
      includesId(course?.studentsEnrolled, user?._id));
  const isInCart = includesId(cart, course?._id);
  const returnToCourse = `${location.pathname}${location.search}`;

  const handleLogin = () => {
    navigate('/login', { state: { redirectTo: returnToCourse } });
  };

  const handleAddToCart = () => {
    if (!course || !isStudent || isEnrolled || isInCart) return;
    dispatch(addToCart(toCartCourse(course)));
  };

  const handleBuyNow = async () => {
    if (!course || !isStudent || isEnrolled || buying) return;

    setBuying(true);
    try {
      await buyCourse([course._id], user, navigate, dispatch, {
        clearCartAfterPurchase: false,
      });
    } finally {
      setBuying(false);
    }
  };

  const instructorName = course?.instructor
    ? `${course.instructor.firstName || ''} ${course.instructor.lastName || ''}`.trim()
    : '';
  const courseTags = Array.isArray(course?.tag)
    ? course.tag
    : course?.tag
      ? [course.tag]
      : [];
  const learningPoints = course?.whatYouWillLearn
    ? course.whatYouWillLearn.split(/\n/).filter(Boolean)
    : [];
  const instructions = Array.isArray(course?.instructions)
    ? course.instructions
    : course?.instructions
      ? [course.instructions]
      : [];

  if (loading) {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-richblack-900 text-richblack-5">
        <div className="text-center">
          <div className="spinner mx-auto" />
          <p className="mt-4 text-richblack-200">Loading course details...</p>
        </div>
      </main>
    );
  }

  if (!course) {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-richblack-900 px-4 text-richblack-5">
        <div className="max-w-lg text-center">
          <h1 className="text-3xl font-semibold text-white">Course unavailable</h1>
          <p className="mt-3 text-richblack-200">
            {errorMessage || 'This course could not be found.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="rounded-md border border-richblack-500 px-5 py-2 font-semibold text-richblack-5 hover:bg-richblack-800"
            >
              Try again
            </button>
            <Link
              to="/catalog"
              className="rounded-md bg-yellow-50 px-5 py-2 font-semibold text-richblack-900"
            >
              Back to catalog
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-richblack-900 text-richblack-5">
      <div className="mx-auto w-11/12 max-w-maxContent py-8">
        <Link
          to="/catalog"
          className="mb-6 inline-flex items-center gap-2 text-sm text-richblack-200 hover:text-yellow-50"
        >
          <AiOutlineArrowLeft />
          Back to catalog
        </Link>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section>
            <div className="flex flex-wrap gap-2">
              {course.category?.name && (
                <span className="rounded-full bg-yellow-50/10 px-3 py-1 text-sm text-yellow-50">
                  {course.category.name}
                </span>
              )}
              {courseTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-richblack-600 px-3 py-1 text-sm text-richblack-200"
                >
                  {tag}
                </span>
              ))}
            </div>

            <h1 className="mt-5 text-3xl font-bold text-white md:text-5xl">
              {course.courseName}
            </h1>
            <p className="mt-4 max-w-3xl text-lg leading-7 text-richblack-200">
              {course.courseDescription}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="font-semibold text-yellow-50">
                {averageRating ? `${averageRating.toFixed(1)} / 5` : 'New course'}
              </span>
              <span className="text-richblack-300">
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
              </span>
              <span className="text-richblack-300">
                {course.studentsEnrolled?.length || 0} learners
              </span>
            </div>

            {instructorName && (
              <div className="mt-6 flex items-center gap-3">
                {course.instructor.image && (
                  <img
                    src={course.instructor.image}
                    alt=""
                    className="h-11 w-11 rounded-full object-cover"
                  />
                )}
                <div>
                  <p className="text-xs text-richblack-300">Created by</p>
                  <p className="font-medium text-white">{instructorName}</p>
                </div>
              </div>
            )}

            <div className="mt-8 overflow-hidden rounded-xl border border-richblack-700 bg-richblack-800">
              <img
                src={course.thumbnail}
                alt={`${course.courseName} course`}
                className="max-h-[420px] w-full object-cover"
              />
            </div>
          </section>

          <aside className="h-fit rounded-xl border border-richblack-700 bg-richblack-800 p-6 lg:sticky lg:top-6">
            <p className="text-sm text-richblack-300">Course price</p>
            <p className="mt-1 text-3xl font-bold text-white">
              {currencyFormatter.format(Number(course.price) || 0)}
            </p>
            <p className="mt-2 text-sm text-richblack-300">
              One-time payment. Access is added to your account after payment verification.
            </p>

            <div className="mt-6 space-y-3">
              {!isSessionChecked ? (
                <button
                  type="button"
                  disabled
                  className="w-full rounded-md bg-richblack-600 px-5 py-3 font-semibold text-richblack-200"
                >
                  Checking account...
                </button>
              ) : !isAuthenticated || !user ? (
                <button
                  type="button"
                  onClick={handleLogin}
                  className="w-full rounded-md bg-yellow-50 px-5 py-3 font-semibold text-richblack-900 hover:bg-yellow-100"
                >
                  Sign in to enroll
                </button>
              ) : isEnrolled ? (
                <Link
                  to="/dashboard/enrolled-courses"
                  className="block w-full rounded-md bg-yellow-50 px-5 py-3 text-center font-semibold text-richblack-900 hover:bg-yellow-100"
                >
                  View my courses
                </Link>
              ) : isStudent ? (
                <>
                  {isInCart ? (
                    <Link
                      to="/dashboard/cart"
                      className="block w-full rounded-md bg-yellow-50 px-5 py-3 text-center font-semibold text-richblack-900 hover:bg-yellow-100"
                    >
                      Go to cart
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="w-full rounded-md bg-yellow-50 px-5 py-3 font-semibold text-richblack-900 hover:bg-yellow-100"
                    >
                      Add to cart
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={buying}
                    className="w-full rounded-md border border-yellow-50 px-5 py-3 font-semibold text-yellow-50 hover:bg-yellow-50/10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {buying ? 'Opening secure checkout...' : 'Buy now'}
                  </button>
                </>
              ) : (
                <p className="rounded-md border border-richblack-600 p-3 text-sm text-richblack-200">
                  Course purchases are available to student accounts.
                </p>
              )}
            </div>

            <div className="mt-6 space-y-3 border-t border-richblack-700 pt-5 text-sm text-richblack-200">
              <p className="flex items-center gap-2">
                <AiOutlinePlayCircle className="text-yellow-50" />
                {course.courseContent?.length || 0} course sections
              </p>
              <p className="flex items-center gap-2">
                <AiOutlineClockCircle className="text-yellow-50" />
                {course.courseContent?.reduce(
                  (count, section) => count + (section.subSection?.length || 0),
                  0
                ) || 0}{' '}
                lessons
              </p>
              <p className="flex items-center gap-2">
                <AiOutlineCheck className="text-yellow-50" />
                Secure checkout through the existing payment flow
              </p>
            </div>
          </aside>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-8">
            <section className="rounded-xl border border-richblack-700 bg-richblack-800 p-6">
              <h2 className="text-2xl font-semibold text-white">What you’ll learn</h2>
              {learningPoints.length ? (
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {learningPoints.map((point, index) => (
                    <li key={`${point}-${index}`} className="flex gap-2 text-richblack-200">
                      <AiOutlineCheck className="mt-1 shrink-0 text-yellow-50" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-richblack-300">Learning outcomes will be added soon.</p>
              )}
            </section>

            <section className="rounded-xl border border-richblack-700 bg-richblack-800 p-6">
              <h2 className="text-2xl font-semibold text-white">Course content</h2>
              <div className="mt-5 divide-y divide-richblack-700">
                {course.courseContent?.length ? (
                  course.courseContent.map((section, index) => (
                    <details key={section._id} className="py-4" open={index === 0}>
                      <summary className="cursor-pointer font-medium text-white">
                        {section.sectionName}
                        <span className="ml-2 text-sm font-normal text-richblack-300">
                          ({section.subSection?.length || 0} lessons)
                        </span>
                      </summary>
                      <ul className="mt-3 space-y-2 pl-1">
                        {(section.subSection || []).map((lesson) => (
                          <li
                            key={lesson._id}
                            className="flex items-center justify-between gap-4 text-sm text-richblack-200"
                          >
                            <span className="flex items-center gap-2">
                              <AiOutlinePlayCircle className="shrink-0 text-richblack-400" />
                              {lesson.title}
                            </span>
                            <span className="shrink-0 text-richblack-400">
                              {formatDuration(lesson.timeDuration)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ))
                ) : (
                  <p className="py-4 text-richblack-300">Course content will be added soon.</p>
                )}
              </div>
            </section>

            {instructions.length > 0 && (
              <section className="rounded-xl border border-richblack-700 bg-richblack-800 p-6">
                <h2 className="text-2xl font-semibold text-white">Requirements</h2>
                <ul className="mt-4 list-inside list-disc space-y-2 text-richblack-200">
                  {instructions.map((instruction, index) => (
                    <li key={`${instruction}-${index}`}>{instruction}</li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded-xl border border-richblack-700 bg-richblack-800 p-6">
              <h2 className="text-2xl font-semibold text-white">Learner reviews</h2>
              {reviews.length ? (
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {reviews.map((review) => {
                    const reviewerName = [
                      review.user?.firstName,
                      review.user?.lastName,
                    ].filter(Boolean).join(' ') || 'Student';

                    return (
                      <article
                        key={review._id}
                        className="rounded-lg border border-richblack-700 p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-white">{reviewerName}</p>
                          <p className="text-sm text-yellow-50">{review.rating} / 5</p>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-richblack-200">
                          {review.review}
                        </p>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-4 text-richblack-300">No reviews yet.</p>
              )}
            </section>
          </div>

          {course.instructor && (
            <aside className="h-fit rounded-xl border border-richblack-700 bg-richblack-800 p-6">
              <h2 className="text-xl font-semibold text-white">Your instructor</h2>
              <div className="mt-4 flex items-center gap-3">
                {course.instructor.image && (
                  <img
                    src={course.instructor.image}
                    alt=""
                    className="h-12 w-12 rounded-full object-cover"
                  />
                )}
                <p className="font-medium text-white">{instructorName || 'Course instructor'}</p>
              </div>
              {course.instructor.additionalDetails?.about && (
                <p className="mt-4 text-sm leading-6 text-richblack-200">
                  {course.instructor.additionalDetails.about}
                </p>
              )}
            </aside>
          )}
        </div>
      </div>
    </main>
  );
};

export default CourseDetails;
