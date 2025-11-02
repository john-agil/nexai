import BlogDataModel from "../DataModel/BlogPageModel.js";

export const createBlog = async (req, res) => {
  try {
    const { title, description, tag, category, postCreate } = req.body;
    const thumbnail = req.files.thumbnail[0].path;
    const coverImage = req.files.coverImage[0].path;
    const blogData = {
      title,
      description,
      tag,
      category,
      postCreate,
      thumbnail,
      coverImage,
    };
    const data = await BlogDataModel.create(blogData);
    res.status(200).json({ message: "success", data: data });
  } catch (error) {
    console.error("Error creating blog post:", error);
    res.status(400).json({
      status: "error",
      message: "Failed to create data",
      error: error,
    });
  }
};

export const updateBlogData = async (req, res) => {
  try {
    const { id, title, description, tag, category, postCreate } = req.body;
    let thumbnail, coverImage;
    if (req.files.thumbnail && req.files.thumbnail.length > 0) {
      thumbnail = req.files.thumbnail[0].path;
    }
    if (req.files.coverImage && req.files.coverImage.length > 0) {
      coverImage = req.files.coverImage[0].path;
    }

    // Construct the updated blog data
    const updatedBlogData = {
      title: title,
      description: description,
      tag: tag,
      category: category,
      postCreate: postCreate,

      ...(thumbnail && { thumbnail: thumbnail }),
      ...(coverImage && { coverImage: coverImage }),
    };

    const data = await BlogDataModel.findByIdAndUpdate(id, updatedBlogData, {
      new: true,
    });
    res.status(200).json({ message: "success", data: data });
  } catch (error) {
    console.error("Error updating blog post:", error);
    res.status(400).json({
      status: "error",
      message: "Failed to update data",
      error: error,
    });
  }
};

export const readBlogDataAll = async (req, res) => {
  try {
    const blogs = await BlogDataModel.find({ active: true }).sort({
      createDate: -1,
    });

    return res.status(200).json({
      status: "success",
      message: "Active blogs fetched successfully",
      data: blogs,
    });
  } catch (error) {
    console.error("Error fetching blog posts:", error);

    return res.status(500).json({
      status: "error",
      message: "Failed to fetch active blogs",
      error: error.message || error,
    });
  }
};

export const blogList = async (req, res) => {
  try {
    const searchValue = req.params.searchKeyword || "0";
    const searchRgx = { $regex: searchValue, $options: "i" };

    const searchQuery =
      searchValue !== "0"
        ? {
            $or: [
              { title: searchRgx },
              { author: searchRgx },
              { category: searchRgx },
              { description: searchRgx },
              { createdAt: searchRgx },
            ],
          }
        : {};

    const users = await BlogDataModel.find(searchQuery).sort({ createdAt: -1 });
    const totalCount = users.length;
    res.status(200).json({
      status: "success",
      data: { users, totalCount },
    });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const deleteBlog = async (req, res) => {
  const id = req.params.id;
  const Query = { _id: id };
  try {
    const data = await BlogDataModel.deleteOne(Query);
    res
      .status(200)
      .json({ status: "success", message: "Delete successfully", data: data });
  } catch (error) {
    res
      .status(400)
      .json({ status: "error", message: "Not delete data", error: error });
  }
};

export const showHideBlog = async (req, res) => {
  const { id, bullionData } = req.body;
  try {
    const matchId = { _id: id };

    const updateData = await BlogDataModel.updateOne(matchId, {
      $set: { active: bullionData },
    });
    if (updateData.nModified === 0) {
      return res.status(404).json({
        status: "failed",
        message: "User not found or no changes applied",
      });
    }
    res.status(200).json({ message: "Update successful" });
  } catch (error) {
    console.error("Error updating data:", error);
    res.status(500).json({
      status: "error",
      message: "An error occurred during data update",
    });
  }
};

export default {
  createBlog,
  readBlogDataAll,
  blogList,
  deleteBlog,
  showHideBlog,
  updateBlogData,
};
