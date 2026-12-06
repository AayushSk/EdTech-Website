const cloudinary = require('cloudinary').v2


exports.uploadImageToCloudinary  = async (file, folder, height, quality) => {
    const config = cloudinary.config();
    const missingConfig = ["cloud_name", "api_key", "api_secret"].filter(
        (key) => !config[key]
    );
    if (missingConfig.length > 0) {
        throw new Error(
            `Cloudinary configuration is missing: ${missingConfig.join(", ")}`
        );
    }

    const options = {folder};
    if(height) {
        options.height = height;
    }
    if(quality) {
        options.quality = quality;
    }
    options.resource_type = "auto";

    return await cloudinary.uploader.upload(file.tempFilePath, options);
} 