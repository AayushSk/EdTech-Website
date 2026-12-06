import React, { useEffect, useState } from "react"

import ReviewSlider from "../../common/ReviewSlider"
import { apiConnector } from "../../../services/apiconnector"
import { ratingsEndpoints } from "../../../services/apis"

const ReviewSection = () => {
  const [reviews, setReviews] = useState([])
  const [pagination, setPagination] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true
    ;(async () => {
      try {
        const { data } = await apiConnector(
          "GET",
          ratingsEndpoints.REVIEWS_DETAILS_API,
          null,
          null,
          { limit: 10 }
        )

        if (isCurrentRequest && data?.success) {
          setReviews(data?.data || [])
          setPagination(data?.pagination || null)
        }
      } catch (error) {
        if (isCurrentRequest) {
          setReviews([])
          setPagination(null)
        }
      }
    })()

    return () => {
      isCurrentRequest = false
    }
  }, [])

  const validReviews = reviews.filter((review) => {
    const rating = Number(review?.rating)
    const text = review?.review?.trim()

    return !Number.isNaN(rating) && rating > 0 && text
  })

  if (validReviews.length === 0) {
    return null
  }

  return (
    <section className="mt-16 w-full sm:mt-20" aria-labelledby="homepage-reviews-title">
      <div className="mx-auto flex w-full max-w-maxContent flex-col items-center gap-4 sm:gap-6">
        <h2
          id="homepage-reviews-title"
          className="px-3 text-center text-3xl font-semibold leading-tight text-white sm:text-4xl"
        >
          Reviews from other learners
        </h2>
        <ReviewSlider reviews={validReviews} pagination={pagination} />
      </div>
    </section>
  )
}

export default ReviewSection