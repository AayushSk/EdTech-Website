const Category = require("../models/Category");
const Course = require("../models/Course");
const { parsePagination, sanitizeRegex } = require("../utils/pagination");
const {
	getOrSetCache,
	invalidateCache,
	invalidatePattern,
	CACHE_KEYS,
} = require("../utils/cache");

exports.createCategory = async (req, res) => {
	try {
		const { name, description } = req.body;
		if (!name) {
			return res
				.status(400)
				.json({ success: false, message: "All fields are required" });
		}
		const CategorysDetails = await Category.create({
			name: name,
			description: description,
		});
		console.log(CategorysDetails);

		// Invalidate cached categories so navbar & dropdown get fresh list
		await invalidateCache(CACHE_KEYS.ALL_CATEGORIES);

		return res.status(200).json({
			success: true,
			message: "Categorys Created Successfully",
		});
	} catch (error) {
		return res.status(500).json({
			success: true,
			message: error.message,
		});
	}
};

exports.showAllCategories = async (req, res) => {
	try {
		// Cache for 1 hour (3600 seconds)
		const allCategorys = await getOrSetCache(CACHE_KEYS.ALL_CATEGORIES, 3600, async () => {
			return await Category.find(
				{},
				{ name: true, description: true }
			);
		});

		res.status(200).json({
			success: true,
			data: allCategorys,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: error.message,
		});
	}
};

exports.categoryPageDetails = async (req, res) => {
	try {
		const { categoryId } = req.query;
		if (!categoryId) {
			return res.status(400).json({
				success: false,
				message: "Category ID is required",
			});
		}

		const { page, limit, skip } = parsePagination(req.query, 10, 10);
		const searchQuery = sanitizeRegex(req.query.searchQuery, 100);

		// Cache for 15 minutes (900 seconds)
		const cacheKey = CACHE_KEYS.CATEGORY_PAGE_DETAILS(
			categoryId,
			page,
			limit,
			searchQuery.toLowerCase(),
		);

		const resultData = await getOrSetCache(cacheKey, 900, async () => {
			const selectedCategory = await Category.findById(categoryId)
				.select("courses")
				.lean();

			if (!selectedCategory) {
				return { notFound: true };
			}

			const selectedCourseConditions = [
				{
					$or: [
						{ category: selectedCategory._id },
						{ _id: { $in: selectedCategory.courses || [] } },
					],
				},
			];
			if (searchQuery) {
				selectedCourseConditions.push({
					$or: [
						{ courseName: { $regex: searchQuery, $options: "i" } },
						{ courseDescription: { $regex: searchQuery, $options: "i" } },
						{ tag: { $regex: searchQuery, $options: "i" } },
					],
				});
			}

			const selectedCourseFilter = {
				status: "Published",
				$and: selectedCourseConditions,
			};
			const totalCourses = await Course.countDocuments(selectedCourseFilter);
			const totalPages = Math.ceil(totalCourses / limit);
			const selectedCourses = await Course.find(selectedCourseFilter)
				.populate([{ path: "instructor" }, { path: "ratingAndReviews" }])
				.sort({ createdAt: -1, _id: 1 })
				.skip(skip)
				.limit(limit)
				.exec();

			const otherCategoryCourseIds = await Category.distinct("courses", {
				_id: { $ne: selectedCategory._id },
			});
			const differentCourses = await Course.find({
				status: "Published",
				category: { $ne: selectedCategory._id },
				_id: { $nin: selectedCategory.courses || [] },
				$or: [
					{
						category: {
							$type: "objectId",
							$ne: selectedCategory._id,
						},
					},
					{ _id: { $in: otherCategoryCourseIds } },
				],
			})
				.populate([{ path: "instructor" }, { path: "ratingAndReviews" }])
				.sort({ createdAt: -1, _id: 1 })
				.limit(3)
				.exec();

			return {
				selectedCourses,
				differentCourses,
				pagination: {
					currentPage: page,
					totalPages,
					totalCourses,
					limit,
					hasNextPage: page < totalPages,
					hasPrevPage: page > 1,
				},
			};
		});

		if (resultData?.notFound) {
			return res.status(404).json({ success: false, message: "Category not found" });
		}

		res.status(200).json({
			selectedCourses: resultData.selectedCourses,
			differentCourses: resultData.differentCourses,
			pagination: resultData.pagination,
			success: true,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Internal server error",
			error: error.message,
		});
	}
};

exports.getMostPopularCourses = async (req, res) => {
	try {
		const popularCourses = await getOrSetCache(
			CACHE_KEYS.MOST_POPULAR_COURSES,
			300,
			async () => {
				const rankedCourses = await Course.aggregate([
					{ $match: { status: "Published" } },
					{
						$project: {
							_id: 1,
							popularityCount: {
								$size: { $ifNull: ["$studentsEnrolled", []] },
							},
						},
					},
					{ $sort: { popularityCount: -1, _id: 1 } },
					{ $limit: 5 },
				]);

				if (!rankedCourses.length) {
					return [];
				}

				const courses = await Course.find(
					{
						_id: { $in: rankedCourses.map((course) => course._id) },
						status: "Published",
					},
					"courseName courseDescription price thumbnail instructor category ratingAndReviews",
				)
					.populate([
						{ path: "instructor", select: "firstName lastName image" },
						{ path: "category", select: "name" },
						{ path: "ratingAndReviews", select: "rating" },
					])
					.lean()
					.exec();

				const coursesById = new Map(
					courses.map((course) => [String(course._id), course]),
				);

				return rankedCourses
					.map((rankedCourse) => {
						const course = coursesById.get(String(rankedCourse._id));
						return course
							? { ...course, popularityCount: rankedCourse.popularityCount }
							: null;
					})
					.filter(Boolean);
			},
		);

		return res.status(200).json({
			success: true,
			data: popularCourses,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Could not fetch popular courses",
			error: error.message,
		});
	}
};

//add course to category
exports.addCourseToCategory = async (req, res) => {
	const { courseId, categoryId } = req.body;
	try {
		const category = await Category.findById(categoryId);
		if (!category) {
			return res.status(404).json({
				success: false,
				message: "Category not found",
			});
		}
		const course = await Course.findById(courseId);
		if (!course) {
			return res.status(404).json({
				success: false,
				message: "Course not found",
			});
		}
		if (category.courses.includes(courseId)) {
			return res.status(200).json({
				success: true,
				message: "Course already exists in the category",
			});
		}
		category.courses.push(courseId);
		await category.save();

		// Course recommendations appear on every category page.
		await invalidatePattern(CACHE_KEYS.CATEGORY_PAGE_DETAILS_PATTERN);
		await invalidateCache(CACHE_KEYS.COURSE_DETAILS(courseId));
		await invalidateCache(CACHE_KEYS.MOST_POPULAR_COURSES);

		return res.status(200).json({
			success: true,
			message: "Course added to category successfully",
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: "Internal server error",
			error: error.message,
		});
	}
};