const Course = require("../models/Course");
const mongoose = require("mongoose");
const Category = require("../models/Category");
const User = require("../models/User");
const { uploadImageToCloudinary } = require("../utils/imageUploader");
const { convertSecondsToDuration}= require("../utils/secToDuration");
const CourseProgress = require("../models/CourseProgress")
const Section = require("../models/Section")
const SubSection = require("../models/SubSection");
const env = require("../config/env");
const { parsePagination, sanitizeRegex } = require("../utils/pagination");
const { getOrSetCache, invalidateCache, invalidatePattern, CACHE_KEYS } = require("../utils/cache");

// Function to create a new course
exports.createCourse = async (req, res) => {
	try {
		// Get user ID from request object
		const userId = req.user.id;

		// Get all required fields from request body
		let {
			courseName,
			courseDescription,
			whatYouWillLearn,
			price,
			tag,
			category,
			status,
			instructions,
		} = req.body;

		// Get thumbnail image from request files
		const thumbnail = req.files.thumbnailImage;
		// Check if any of the required fields are missing
		if (
			!courseName ||
			!courseDescription ||
			!whatYouWillLearn ||
			!price ||
			!tag ||
			!thumbnail ||
			!category
		) {
			return res.status(400).json({
				success: false,
				message: "All Fields are Mandatory",
			});
		}
		if (!status || status === undefined) {
			status = "Draft";
		}

		// Check if the user is an instructor
		const instructorDetails = await User.findById(userId, {
			accountType: "Instructor",
		});


		if (!instructorDetails) {
			return res.status(404).json({
				success: false,
				message: "Instructor Details Not Found",
			});
		}
		// Check if the tag given is valid
		const categoryDetails = await Category.findById(category);
		if (!categoryDetails) {
			return res.status(404).json({
				success: false,
				message: "Category Details Not Found",
			});
		}

		// Upload the Thumbnail to Cloudinary
		let thumbnailImage;
		try {
			thumbnailImage = await uploadImageToCloudinary(
				thumbnail,
				env.CLOUDINARY.FOLDER_NAME
			);
		} catch {
			return res.status(502).json({
				success: false,
				message:
					"Thumbnail upload failed. Verify the Cloudinary configuration and upload permissions.",
			});
		}

		// Create a new course with the given details
		const newCourse = await Course.create({
			courseName,
			courseDescription,
			instructor: instructorDetails._id,
			whatYouWillLearn: whatYouWillLearn,
			price,
			tag: tag,
			category: categoryDetails._id,
			thumbnail: thumbnailImage.secure_url,
			status: status,
			instructions: instructions,
		});

		// Add the new course to the User Schema of the Instructor
		await User.findByIdAndUpdate(
			{
				_id: instructorDetails._id,
			},
			{
				$push: {
					courses: newCourse._id,
				},
			},
			{ new: true }
		);
		// Add the new course to the Categories
		await Category.findByIdAndUpdate(
			{ _id: category },
			{
				$push: {
					course: newCourse._id,
				},
			},
			{ new: true }
		);
		// Invalidate course list caches so new course shows up in catalog
		await invalidatePattern("courses:page:*");
		await invalidatePattern(CACHE_KEYS.CATEGORY_PAGE_DETAILS_PATTERN);
		await invalidateCache(CACHE_KEYS.MOST_POPULAR_COURSES);
		if (userId) {
			await invalidateCache(CACHE_KEYS.INSTRUCTOR_DASHBOARD(userId));
			await invalidatePattern(`instructor:${userId}:courses:*`);
		}

		// Return the new course and a success message
		res.status(200).json({
			success: true,
			data: newCourse,
			message: "Course Created Successfully",
		});
	} catch (error) {
		// Handle any errors that occur during the creation of the course
		console.error("Course creation failed", {
			name: error?.name,
			code: error?.code,
			message: error?.message,
		});
		res.status(500).json({
			success: false,
			message: "Failed to create course",
		});
	}
};

exports.getAllCourses = async (req, res) => {
	try {
		const { page, limit, skip } = parsePagination(req.query, 10, 10);
		const cacheKey = CACHE_KEYS.ALL_COURSES(page, limit);

		// Cache for 10 minutes (600 seconds)
		const cachedResult = await getOrSetCache(cacheKey, 600, async () => {
			const totalCourses = await Course.countDocuments();
			const totalPages = Math.ceil(totalCourses / limit);

			const allCourses = await Course.find(
				{},
				{
					courseName: true,
					price: true,
					thumbnail: true,
					instructor: true,
					ratingAndReviews: true,
					studentsEnroled: true,
				}
			)
				.populate("instructor")
				.skip(skip)
				.limit(limit)
				.exec();

			return {
				allCourses,
				pagination: {
					currentPage: page,
					totalPages: totalPages,
					totalCourses: totalCourses,
					limit: limit,
					hasNextPage: page < totalPages,
					hasPrevPage: page > 1,
				},
			};
		});

		return res.status(200).json({
			success: true,
			data: cachedResult.allCourses,
			pagination: cachedResult.pagination,
		});
	} catch (error) {
		console.log(error);
		return res.status(404).json({
			success: false,
			message: `Can't Fetch Course Data`,
			error: error.message,
		});
	}
};

//getCourseDetails





exports.getCourseDetails = async (req, res) => {
	try {
		const { courseId } = req.query;
		if (!courseId) {
			return res.status(400).json({
				success: false,
				message: "Course ID is required",
			});
		}

		const cacheKey = CACHE_KEYS.COURSE_DETAILS(courseId);

		// Cache for 30 minutes (1800 seconds)
		const courseDetails = await getOrSetCache(cacheKey, 1800, async () => {
			const details = await Course.find({ _id: courseId, status: "Published" })
				.populate({
					path: "instructor",
					populate: { path: "additionalDetails" },
				})
				.populate("category")
				.populate({
					path: "ratingAndReviews",
					populate: {
						path: "user",
						select: "firstName lastName accountType image",
					},
				})
				.populate({
					path: "courseContent",
					populate: {
						path: "subSection",
						select: "title timeDuration description",
					},
				})
				.exec();

			return details && details.length > 0 ? details : null;
		});

		if (!courseDetails) {
			return res.status(404).json({
				success: false,
				message: "Course Not Found",
			});
		}

		return res.status(200).json({
			success: true,
			message: "Course fetched successfully now",
			data: courseDetails,
		});
	} catch (error) {
		console.log(error);
        return res.status(404).json({
            success:false,
			message:`Can't Fetch Course Data`,
			error:error.message
        })
		
	}

}



// Function to get all courses of a particular instructor
exports.getInstructorCourses = async (req, res) => {
	try {
		// Get user ID from request object
		const userId = req.user.id;
		const { page, limit, skip } = parsePagination(req.query, 10, 10);
		const cacheKey = CACHE_KEYS.INSTRUCTOR_COURSES(userId, page, limit);

		// Cache for 10 minutes (600 seconds)
		const cachedResult = await getOrSetCache(cacheKey, 600, async () => {
			const totalCourses = await Course.countDocuments({ instructor: userId });
			const totalPages = Math.ceil(totalCourses / limit);

			// Find all courses of the instructor with pagination
			const allCourses = await Course.find({ instructor: userId })
				.sort({ createdAt: -1 })
				.skip(skip)
				.limit(limit);

			return {
				allCourses,
				pagination: {
					currentPage: page,
					totalPages: totalPages,
					totalCourses: totalCourses,
					limit: limit,
					hasNextPage: page < totalPages,
					hasPrevPage: page > 1,
				},
			};
		});

		// Return all courses of the instructor
		res.status(200).json({
			success: true,
			data: cachedResult.allCourses,
			pagination: cachedResult.pagination,
		});
	} catch (error) {
		// Handle any errors that occur during the fetching of the courses
		console.error(error);
		res.status(500).json({
			success: false,
			message: "Failed to fetch courses",
			error: error.message,
		});
	}
}





//Edit Course Details
exports.editCourse = async (req, res) => {
	try {
	  const { courseId } = req.query
	  const updates = req.body
	  const course = await Course.findById(courseId)
  
	  if (!course) {
		return res.status(404).json({ error: "Course not found" })
	  }
  
	  // If Thumbnail Image is found, update it
	  if (req.files) {
		console.log("thumbnail update")
		const thumbnail = req.files.thumbnailImage
		const thumbnailImage = await uploadImageToCloudinary(
		  thumbnail,
		  env.CLOUDINARY.FOLDER_NAME
		)
		course.thumbnail = thumbnailImage.secure_url
	  }
  
	  // Update only the fields that are present in the request body
	  for (const key in updates) {
		if (updates.hasOwnProperty(key)) {
		  if (key === "tag" || key === "instructions") {
			course[key] = JSON.parse(updates[key])
		  } else {
			course[key] = updates[key]
		  }
		}
	  }
  
	  await course.save()
  
	  const updatedCourse = await Course.findOne({
		_id: courseId,
	  })
		.populate({
		  path: "instructor",
		  populate: {
			path: "additionalDetails",
		  },
		})
		.populate("category")
		.populate("ratingAndReviews")
		.populate({
		  path: "courseContent",
		  populate: {
			path: "subSection",
		  },
		})
		.exec()
  
	  // Invalidate specific course cache, category page, and paginated course list
	  await invalidateCache(CACHE_KEYS.COURSE_DETAILS(courseId));
	  await invalidatePattern("courses:page:*");
	  await invalidatePattern(CACHE_KEYS.CATEGORY_PAGE_DETAILS_PATTERN);
	  await invalidateCache(CACHE_KEYS.MOST_POPULAR_COURSES);
	  const instructorId = course.instructor?._id || course.instructor || req.user.id;
	  if (instructorId) {
		await invalidateCache(CACHE_KEYS.INSTRUCTOR_DASHBOARD(instructorId));
		await invalidatePattern(`instructor:${instructorId}:courses:*`);
	  }

	  res.json({
		success: true,
		message: "Course updated successfully",
		data: updatedCourse,
	  })
	} catch (error) {
	  console.error(error)
	  res.status(500).json({
		success: false,
		message: "Internal server error",
		error: error.message,
	  })
	}
  }




  //get full course details
  exports.getFullCourseDetails = async (req, res) => {
	try {
	  const { courseId } = req.query
	  const userId = req.user.id
	  if (!mongoose.Types.ObjectId.isValid(courseId)) {
		return res.status(400).json({
		  success: false,
		  message: "A valid course ID is required",
		})
	  }
	  const enrolledCourse = await Course.exists({
		_id: courseId,
		studentsEnrolled: userId,
	  })
	  if (!enrolledCourse) {
		return res.status(403).json({
		  success: false,
		  message: "Course enrollment is required to view lessons",
		})
	  }
	  const courseDetails = await Course.findOne({
		_id: courseId,
	  })
		.populate({
		  path: "instructor",
		  populate: {
			path: "additionalDetails",
		  },
		})
		.populate("category")
		.populate("ratingAndReviews")
		.populate({
		  path: "courseContent",
		  populate: {
			path: "subSection",
		  },
		})
		.exec()

		
	  let courseProgressCount = await CourseProgress.findOne({
		courseID: courseId,
		userID: userId,
	  })
  
	  console.log("courseProgressCount : ", courseProgressCount)
  
	  if (!courseDetails) {
		return res.status(400).json({
		  success: false,
		  message: `Could not find course with id: ${courseId}`,
		})
	  }
  
	  // if (courseDetails.status === "Draft") {
	  //   return res.status(403).json({
	  //     success: false,
	  //     message: `Accessing a draft course is forbidden`,
	  //   });
	  // }
  
	  let totalDurationInSeconds = 0
	  courseDetails.courseContent.forEach((content) => {
		content.subSection.forEach((subSection) => {
		  const timeDurationInSeconds = parseInt(subSection.timeDuration)
		  totalDurationInSeconds += timeDurationInSeconds;
		})
	  })
  
	  const totalDuration = convertSecondsToDuration(totalDurationInSeconds)
  
	  return res.status(200).json({
		success: true,
		data: {
		  courseDetails,
		  totalDuration,
		  completedVideos: courseProgressCount?.completedVideos
			? courseProgressCount?.completedVideos
			: ["none"],
		},
	  })
	} catch (error) {
	  return res.status(500).json({
		success: false,
		message: error.message,
	  })
	}
  }


//Delete Course
exports.deleteCourse = async (req, res) => {
	try {
	  const { courseId } = req.params
	  // Find the course
	  const course = await Course.findById(courseId)
	  if (!course) {
		return res.status(404).json({ message: "Course not found" })
	  }
  
	  // Unenroll students from the course
	  const studentsEnrolled = course.studentsEnrolled || []
	  for (const studentId of studentsEnrolled) {
		await User.findByIdAndUpdate(studentId, {
		  $pull: { courses: courseId },
		});
		await invalidatePattern(`user:${studentId}:enrolled_courses:*`);
	  }
  
	  // Delete sections and sub-sections
	  const courseSections = course.courseContent
	  for (const sectionId of courseSections) {
		// Delete sub-sections of the section
		const section = await Section.findById(sectionId)
		if (section) {
		  const subSections = section.subSection
		  for (const subSectionId of subSections) {
			await SubSection.findByIdAndDelete(subSectionId);
		  }
		}
  
		// Delete the section
		await Section.findByIdAndDelete(sectionId)
	  }
  
	  // Delete the course
	  await Course.findByIdAndDelete(courseId)

	  //Delete course id from Category
	  await Category.findByIdAndUpdate(course.category._id, {
		$pull: { courses: courseId },
	     })
	
	//Delete course id from Instructor
	await User.findByIdAndUpdate(course.instructor._id, {
		$pull: { courses: courseId },
		 })
  
	  // Invalidate course caches
	  await invalidateCache(CACHE_KEYS.COURSE_DETAILS(courseId));
	  await invalidatePattern("courses:page:*");
	  await invalidatePattern(CACHE_KEYS.CATEGORY_PAGE_DETAILS_PATTERN);
	  await invalidateCache(CACHE_KEYS.MOST_POPULAR_COURSES);
	  const instructorId = course.instructor?._id || course.instructor;
	  if (instructorId) {
		await invalidateCache(CACHE_KEYS.INSTRUCTOR_DASHBOARD(instructorId));
		await invalidatePattern(`instructor:${instructorId}:courses:*`);
	  }

	  return res.status(200).json({
		success: true,
		message: "Course deleted successfully",
	  })
	} catch (error) {
	  console.error(error)
	  return res.status(500).json({
		success: false,
		message: "Server error",
		error: error.message,
	  })
	}
  }



  //search course by title,description and tags array
  exports.searchCourse = async (req, res) => {
	try {
	  const { searchQuery } = req.query;
	  const { page, limit, skip } = parsePagination(req.query, 10, 10);

	  // Sanitize and escape regex characters to prevent ReDoS or regex injection
	  const safeQuery = sanitizeRegex(searchQuery, 100);
	  const cacheKey = CACHE_KEYS.SEARCH_COURSES(safeQuery.toLowerCase(), page, limit);

	  const result = await getOrSetCache(cacheKey, 120, async () => {
		const filter = safeQuery
		  ? {
			  $or: [
				{ courseName: { $regex: safeQuery, $options: "i" } },
				{ courseDescription: { $regex: safeQuery, $options: "i" } },
				{ tag: { $regex: safeQuery, $options: "i" } },
			  ],
			}
		  : {};

		const totalCourses = await Course.countDocuments(filter);
		const totalPages = Math.ceil(totalCourses / limit);

		const courses = await Course.find(filter)
		  .populate({ path: "instructor" })
		  .populate("category")
		  .populate("ratingAndReviews")
		  .skip(skip)
		  .limit(limit)
		  .exec();

		return {
		  courses,
		  pagination: {
			currentPage: page,
			totalPages: totalPages,
			totalCourses: totalCourses,
			limit: limit,
			hasNextPage: page < totalPages,
			hasPrevPage: page > 1,
		  },
		};
	  });

	  return res.status(200).json({
		success: true,
		data: result.courses,
		pagination: result.pagination,
	  });
	} catch (error) {
	  return res.status(500).json({
		success: false,
		message: error.message,
	  });
	}		
}					

//mark lecture as completed
exports.markLectureAsComplete = async (req, res) => {
	const { courseId, subSectionId } = req.body;
	const userId = req.user.id;

	if (!courseId || !subSectionId) {
		return res.status(400).json({
			success: false,
			message: "Missing required fields",
		});
	}

	try {
		const course = await Course.findOne({
			_id: courseId,
			studentsEnrolled: userId,
		}).select("courseContent");

		if (!course) {
			return res.status(403).json({
				success: false,
				message: "You are not enrolled in this course",
			});
		}

		const section = await Section.exists({
			_id: { $in: course.courseContent },
			subSection: subSectionId,
		});

		if (!section) {
			return res.status(404).json({
				success: false,
				message: "Lecture not found in this course",
			});
		}

		const progress = await CourseProgress.findOne({
			userID: userId,
			courseID: courseId,
		});

		if (!progress) {
			return res.status(404).json({
				success: false,
				message: "Course progress was not initialized",
			});
		}

		if (progress.completedVideos.some((completedId) => completedId.equals(subSectionId))) {
			return res.status(400).json({
				success: false,
				message: "Lecture already marked as complete",
			});
		}

		progress.completedVideos.addToSet(subSectionId);
		const sections = await Section.find({ _id: { $in: course.courseContent } }).select("subSection");
		const totalLectures = sections.reduce((total, item) => total + item.subSection.length, 0);
		progress.completionPercentage = totalLectures
			? Math.round((Math.min(progress.completedVideos.length, totalLectures) / totalLectures) * 100)
			: 0;
		await progress.save();

		// Invalidate user enrolled courses cache so progress updates in real-time
		await invalidatePattern(`user:${userId}:enrolled_courses:*`);

		return res.status(200).json({
			success: true,
			message: "Lecture marked as complete",
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: error.message,
		});
	}
};