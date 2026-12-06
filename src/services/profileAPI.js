import { toast } from "react-hot-toast"

import { setLoading, setUser } from "../slices/profileSlice"
import { apiConnector } from "./apiconnector"
import { profileEndpoints } from "./apis"
import { logout } from "./authAPI"

const {
  GET_USER_DETAILS_API,
  GET_USER_ENROLLED_COURSES_API,
  GET_ALL_INSTRUCTOR_DASHBOARD_DETAILS_API,
} = profileEndpoints

export function getUserDetails(navigate) {
  return async (dispatch) => {
    const toastId = toast.loading("Loading...")
    dispatch(setLoading(true))
    try {
      const response = await apiConnector("GET", GET_USER_DETAILS_API)
      console.log("GET_USER_DETAILS API RESPONSE............", response)

      if (!response.data.success) {
        throw new Error(response.data.message)
      }
      const userImage = response.data.data.image
        ? response.data.data.image
        : `https://api.dicebear.com/5.x/initials/svg?seed=${response.data.data.firstName} ${response.data.data.lastName}`
      dispatch(setUser({ ...response.data.data, image: userImage }))
    } catch (error) {
      dispatch(logout(navigate))
      console.log("GET_USER_DETAILS API ERROR............", error)
      toast.error("Could Not Get User Details")
    }
    toast.dismiss(toastId)
    dispatch(setLoading(false))
  }
}

export async function getUserEnrolledCourses(page = 1, limit = 10) {
  let result = { courses: [], pagination: null }
  try {
    // console.log("BEFORE Calling BACKEND API FOR ENROLLED COURSES");
    // const header= 
    const response = await apiConnector(
      "GET",
      GET_USER_ENROLLED_COURSES_API,
      null,
      null,
      { page, limit },
    )
    console.log("AFTER Calling BACKEND API FOR ENROLLED COURSES");
    // console.log(
    //   "GET_USER_ENROLLED_COURSES_API API RESPONSE............",
    //   response
    // )

    if (!response.data.success) {
      throw new Error(response.data.message)
    }
    const responseData = response?.data?.data
    result = {
      courses: Array.isArray(responseData)
        ? responseData
        : (responseData?.courses || []),
      pagination:
        response?.data?.pagination || responseData?.pagination || null,
    }
  } catch (error) {
    console.log("GET_USER_ENROLLED_COURSES_API API ERROR............", error)
    toast.error("Could Not Get Enrolled Courses")
  }
  return result
}

export async function getInstructorData(signal) {
  const toastId = toast.loading("Loading...");
  try{
    const response = await apiConnector(
      "GET",
      GET_ALL_INSTRUCTOR_DASHBOARD_DETAILS_API,
      null,
      null,
      null,
      signal
    )
    console.log("GET_INSTRUCTOR_API_RESPONSE", response);
    if (!response?.data?.success || !Array.isArray(response.data.data)) {
      throw new Error(
        response?.data?.message || "Invalid instructor dashboard response."
      )
    }
    return response.data.data
  }
  catch(error) {
    console.log("GET_INSTRUCTOR_API ERROR", error);
    throw new Error(
      error?.response?.data?.message ||
        error?.message ||
        "Could not load instructor dashboard."
    )
  } finally {
    toast.dismiss(toastId);
  }
}