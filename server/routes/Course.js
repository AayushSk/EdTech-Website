// Import the required modules
const express = require("express")
const router = express.Router()

// Import the Controllers

// Course Controllers Import
const {
  createCourse,
  getAllCourses,
  getCourseDetails,
  getInstructorCourses,
  editCourse,
  getFullCourseDetails,
  deleteCourse,
  searchCourse,
  markLectureAsComplete,
} = require("../controllers/Course")


// Categories Controllers Import
const {
  showAllCategories,
  createCategory,
  categoryPageDetails,
  getMostPopularCourses,
  addCourseToCategory,
} = require("../controllers/Category")

// Sections Controllers Import
const {
  createSection,
  updateSection,
  deleteSection,
} = require("../controllers/Section")

// Sub-Sections Controllers Import
const {
  createSubSection,
  generateVideoUploadSignature,
  updateSubSection,
  deleteSubSection,
} = require("../controllers/Subsection")

// Rating Controllers Import
const {
  createRating,
  getAverageRating,
  getAllRating,
} = require("../controllers/RatingAndReviews")

// Importing Middlewares
const { auth, isInstructor, isStudent, isAdmin } = require("../middlewares/auth")
const { searchLimiter } = require("../middlewares/rateLimiter")

// ********************************************************************************************************
//                                      Course routes
// ********************************************************************************************************

// Courses can Only be Created by Instructors
router.post("/createCourse", auth, isInstructor, createCourse)
//Add a Section to a Course
router.post("/addSection", auth, isInstructor, createSection)
// Update a Section
router.patch("/updateSection", auth, isInstructor, updateSection)
// Delete a Section
router.delete("/:courseId/sections/:sectionId", auth, isInstructor, deleteSection)
// Edit Sub Section
router.patch("/updateSubSection", auth, isInstructor, updateSubSection)
// Delete Sub Section
router.delete(
  "/:courseId/sections/:sectionId/subsections/:subSectionId",
  auth,
  isInstructor,
  deleteSubSection
)
// Add a Sub Section to a Section
router.post("/generateVideoUploadSignature", auth, isInstructor, generateVideoUploadSignature)
router.post("/addSubSection", auth, isInstructor, createSubSection)
// Get all Registered Courses
router.get("/getAllCourses", getAllCourses)
router.get("/getMostPopularCourses", getMostPopularCourses)
// Get Details for a Specific Courses
router.get("/getCourseDetails", getCourseDetails)
// Edit a Course
router.patch("/editCourse", auth, isInstructor, editCourse)
// Get all Courses of a Specific Instructor
router.get("/getInstructorCourses", auth, isInstructor, getInstructorCourses)
//Get full course details
router.get("/getFullCourseDetails", auth, getFullCourseDetails)
// Delete a Course
router.delete("/:courseId", auth, deleteCourse)
// Search Courses
router.get("/searchCourse", searchLimiter, searchCourse);
//mark lecture as complete
router.post("/updateCourseProgress", auth, isStudent, markLectureAsComplete);



// ********************************************************************************************************
//                                      Category routes (Only by Admin)
// ********************************************************************************************************
// Category can Only be Created by Admin
// TODO: Put IsAdmin Middleware here
router.post("/createCategory", auth, isAdmin, createCategory)
router.get("/showAllCategories", showAllCategories)
router.get("/getCategoryPageDetails", categoryPageDetails)
router.post("/addCourseToCategory", auth, isInstructor, addCourseToCategory);

// ********************************************************************************************************
//                                      Rating and Review
// ********************************************************************************************************
router.post("/createRating", auth, isStudent, createRating)
router.get("/getAverageRating", getAverageRating)
router.get("/getReviews", getAllRating)

module.exports = router;