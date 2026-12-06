import React, { useState } from "react"
import ReactStars from "react-rating-stars-component"
import { FaStar } from "react-icons/fa"

import { apiConnector } from "../../services/apiconnector"
import { ratingsEndpoints } from "../../services/apis"

function ReviewSlider({ reviews: reviewsProp = [], pagination: paginationProp = null }) {
  const [reviews, setReviews] = useState(reviewsProp)
  const [pagination, setPagination] = useState(paginationProp)
  const [loadingMore, setLoadingMore] = useState(false)
  const truncateWords = 15

  const loadMoreReviews = async () => {
    if (!pagination?.hasNextPage || loadingMore) return

    setLoadingMore(true)
    try {
      const { data } = await apiConnector(
        "GET",
        ratingsEndpoints.REVIEWS_DETAILS_API,
        null,
        null,
        { limit: pagination.limit || 10, cursor: pagination.nextCursor }
      )

      if (data?.success) {
        setReviews((currentReviews) => [
          ...currentReviews,
          ...(Array.isArray(data?.data) ? data.data : []),
        ])
        setPagination(data?.pagination || null)
      }
    } catch (error) {
      console.error("Failed to fetch more reviews:", error)
    } finally {
      setLoadingMore(false)
    }
  }

  const validReviews = reviews.filter((review) => {
    const rating = Number(review?.rating)
    const text = review?.review?.trim()

    return !Number.isNaN(rating) && rating > 0 && text
  })

  if (validReviews.length === 0) {
    return null
  }

  return (
    <div className="text-white w-full">
      <div className="my-6 w-full sm:my-8">
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 sm:gap-6">
          {validReviews.map((review, i) => {
            const reviewText = review?.review || ""
            const truncatedReview =
              reviewText.split(" ").length > truncateWords
                ? `${reviewText
                    .split(" ")
                    .slice(0, truncateWords)
                    .join(" ")} ...`
                : reviewText

            return (
              <div
                key={i}
                className="flex min-h-[260px] w-[85%] basis-[85%] flex-none snap-start flex-col rounded-lg bg-richblack-800 p-5 text-sm text-richblack-25 shadow-sm shadow-richblack-700 sm:w-auto sm:basis-[calc(50%_-_0.75rem)] lg:basis-[calc(33.333%_-_1rem)]"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <img
                    src={
                      review?.user?.image
                        ? review?.user?.image
                        : `https://api.dicebear.com/5.x/initials/svg?seed=${review?.user?.firstName} ${review?.user?.lastName}`
                    }
                    alt=""
                    className="h-10 w-10 flex-shrink-0 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold leading-5 text-richblack-5">{`${review?.user?.firstName} ${review?.user?.lastName}`}</p>
                    <p className="mt-1 line-clamp-2 text-xs font-medium leading-5 text-richblack-300">
                      {review?.course?.courseName}
                    </p>
                  </div>
                </div>
                <p className="mt-5 flex-1 break-words font-medium leading-6 text-richblack-25">
                  {truncatedReview}
                </p>
                <div className="mt-5 flex flex-nowrap items-center gap-2">
                  <h3 className="font-semibold text-yellow-100">
                    {Number(review.rating).toFixed(1)}
                  </h3>
                  <ReactStars
                    count={5}
                    value={Number(review.rating)}
                    size={18}
                    edit={false}
                    activeColor="#ffd700"
                    emptyIcon={<FaStar />}
                    fullIcon={<FaStar />}
                  />
                </div>
              </div>
            )
          })}
        </div>
        {pagination?.hasNextPage && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={loadMoreReviews}
              disabled={loadingMore}
              className="rounded-md border border-richblack-500 px-4 py-2 text-sm font-medium text-richblack-50 transition hover:border-yellow-50 disabled:cursor-wait disabled:opacity-60"
            >
              {loadingMore ? "Loading..." : "Load more reviews"}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default ReviewSlider