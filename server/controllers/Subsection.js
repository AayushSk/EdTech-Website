// Import necessary modules
const Section = require("../models/Section");
const SubSection = require("../models/SubSection");
const Course = require("../models/Course");
const { uploadImageToCloudinary } = require("../utils/imageUploader");
const env = require("../config/env");
const cloudinary = require("cloudinary").v2;
const { invalidateCache, CACHE_KEYS } = require("../utils/cache");

exports.generateVideoUploadSignature = async (req, res) => {
	try {
		const { CLOUD_NAME, API_KEY, API_SECRET, FOLDER_NAME } = env.CLOUDINARY;
		if (!CLOUD_NAME || !API_KEY || !API_SECRET) {
			return res.status(500).json({
				success: false,
				message: "Cloudinary upload is not configured on the server.",
			});
		}

		const timestamp = Math.floor(Date.now() / 1000);
		const paramsToSign = { timestamp };
		if (FOLDER_NAME) {
			paramsToSign.folder = FOLDER_NAME;
		}

		const signature = cloudinary.utils.api_sign_request(
			paramsToSign,
			API_SECRET
		);

		return res.status(200).json({
			success: true,
			data: {
				cloudName: CLOUD_NAME,
				apiKey: API_KEY,
				timestamp,
				folder: paramsToSign.folder || null,
				signature,
			},
		});
	} catch (error) {
		console.error("Could not sign lecture video upload:", error.message);
		return res.status(500).json({
			success: false,
			message: "Could not prepare lecture video upload.",
		});
	}
};

// Create a new sub-section for a given section
exports.createSubSection = async (req, res) => {
	try {
		// Extract necessary information from the request body
		const { sectionId, title, description, courseId, videoUrl } = req.body || {};

		// Check if all necessary fields are provided
		if (!sectionId || !title || !description || !courseId || !videoUrl) {
			return res.status(400).json({
				success: false,
				message:
					"Section, course, title, description, and video URL are required.",
			});
		}

		let parsedVideoUrl;
		try {
			parsedVideoUrl = new URL(videoUrl);
		} catch {
			return res.status(400).json({
				success: false,
				message: "A valid Cloudinary video URL is required.",
			});
		}

		const cloudinaryVideoPath = `/${env.CLOUDINARY.CLOUD_NAME}/video/upload/`;
		if (
			parsedVideoUrl.protocol !== "https:" ||
			parsedVideoUrl.hostname !== "res.cloudinary.com" ||
			!parsedVideoUrl.pathname.startsWith(cloudinaryVideoPath)
		) {
			return res.status(400).json({
				success: false,
				message: "A valid Cloudinary video URL is required.",
			});
		}

		const ifsection= await Section.findById(sectionId);
		if (!ifsection) {
            return res
                .status(404)
                .json({ success: false, message: "Section not found" });
        }


		// Create a new sub-section with the necessary information
		const SubSectionDetails = await SubSection.create({
			title: title,
			// timeDuration: timeDuration,
			description: description,
			videoUrl,
		});

		// Update the corresponding section with the newly created sub-section
		const updatedSection = await Section.findByIdAndUpdate(
			{ _id: sectionId },
			{ $push: { subSection: SubSectionDetails._id } },
			{ new: true }
		).populate("subSection");

		const updatedCourse = await Course.findById(courseId).populate({ path: "courseContent", populate: { path: "subSection" } }).exec();
		
		// Invalidate cached course details
		if (courseId) {
			await invalidateCache(CACHE_KEYS.COURSE_DETAILS(courseId));
		}

		// Return the updated section in the response
		return res.status(200).json({ success: true, data: updatedCourse });
	} catch (error) {
		// Handle any errors that may occur during the process
		console.error("Error creating new sub-section:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
			error: error.message,
		});
	}
};


// UPDATE a sub-section
exports.updateSubSection = async (req,res) => {

	try {
		// Extract necessary information from the request body
		const { SubsectionId, title , description,courseId } = req.body;
		const video = req?.files?.videoFile;

		
		let uploadDetails = null;
		// Upload the video file to Cloudinary
		if(video){
		 uploadDetails = await uploadImageToCloudinary(
			video,
			env.CLOUDINARY.FOLDER_NAME
		);
		}

		// Create a new sub-section with the necessary information
		const SubSectionDetails = await SubSection.findByIdAndUpdate({_id:SubsectionId},{
			title: title || SubSection.title,
			// timeDuration: timeDuration,
			description: description || SubSection.description,
			videoUrl: uploadDetails?.secure_url || SubSection.videoUrl,
		},{ new: true });

		
		const updatedCourse = await Course.findById(courseId).populate({ path: "courseContent", populate: { path: "subSection" } }).exec();
		
		// Invalidate cached course details
		if (courseId) {
			await invalidateCache(CACHE_KEYS.COURSE_DETAILS(courseId));
		}

		// Return the updated section in the response
		return res.status(200).json({ success: true, data: updatedCourse });
	} catch (error) {
		// Handle any errors that may occur during the process
		console.error("Error creating new sub-section:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
			error: error.message,
		});
	}

}


exports.deleteSubSection = async(req, res) => {

	try {
		const { subSectionId, sectionId, courseId } = req.params;
	if(!subSectionId || !sectionId){
		return res.status(404).json({
            success: false,
            message: "all fields are required",
        });
	}
	const ifsubSection = await SubSection.findById({_id:subSectionId});
	const ifsection= await Section.findById({_id:sectionId});
	if(!ifsubSection){
		return res.status(404).json({
            success: false,
            message: "Sub-section not found",
        });
	}
	if(!ifsection){
		return res.status(404).json({
            success: false,
            message: "Section not found",
        });
    }
	await SubSection.findByIdAndDelete(subSectionId);
	await Section.findByIdAndUpdate({_id:sectionId},{$pull:{subSection:subSectionId}},{new:true});
	const updatedCourse = await Course.findById(courseId).populate({ path: "courseContent", populate: { path: "subSection" } }).exec();
	
	// Invalidate cached course details
	if (courseId) {
		await invalidateCache(CACHE_KEYS.COURSE_DETAILS(courseId));
	}

	return res.status(200).json({ success: true, message: "Sub-section deleted", data: updatedCourse });
		
	} catch (error) {
		// Handle any errors that may occur during the process
        console.error("Error deleting sub-section:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message,
        });
		
	}
};