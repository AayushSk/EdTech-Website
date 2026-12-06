import { useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"

import IconBtn from "../../../common/IconBtn"
import { buyCourse } from "../../../../services/studentFeaturesAPI"

export default function RenderTotalAmount() {
  const [loading, setLoading] = useState(false)
  const loadingRef = useRef(false)
  const { total, cart } = useSelector((state) => state.cart)
  const { user } = useSelector((state) => state.profile)
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const handleBuyCourse = async () => {
    if (loadingRef.current || !cart.length) return

    const courses = cart.map((course) => course._id)
    loadingRef.current = true
    setLoading(true)
    try {
      await buyCourse(courses, user, navigate, dispatch)
    } finally {
      loadingRef.current = false
      setLoading(false)
    }
  }

  return (
    <aside className="w-full shrink-0 rounded-xl border border-richblack-700 bg-richblack-800 p-5 sm:p-6 lg:sticky lg:top-6 lg:w-80">
      <h2 className="text-lg font-semibold text-white">Order summary</h2>
      <div className="mt-5 flex items-center justify-between gap-3 text-sm text-richblack-200">
        <span>Courses</span>
        <span>{cart.length}</span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-richblack-700 pt-4">
        <p className="font-medium text-richblack-200">Total</p>
        <p className="text-2xl font-semibold text-yellow-50">
          ₹{(Number(total) || 0).toLocaleString("en-IN")}
        </p>
      </div>
      <p className="mt-3 text-xs leading-5 text-richblack-300">
        You’ll get access to these courses after your payment is verified.
      </p>
      <IconBtn
        text={loading ? "Opening checkout..." : "Continue to checkout"}
        onclick={handleBuyCourse}
        disabled={loading || !cart.length}
        customClasses="mt-6 min-h-12 w-full justify-center"
      >
        {loading && (
          <span
            aria-label="Loading"
            className="h-4 w-4 animate-spin rounded-full border-2 border-richblack-900 border-t-transparent"
          />
        )}
      </IconBtn>
    </aside>
  )
}