import BlogAutomationModel from "../DataModel/blogAutomationModel.js";

export const activateBlogPlugin = async (req, res) => {
  try {
    const { secretKey, domainName, selectedPlatform, activatedAt } = req.body;

    if (!secretKey || !domainName || !selectedPlatform || !activatedAt) {
      return res.status(400).json({ error: "All fields are required." });
    }
    const newActivation = new BlogAutomationModel({
      secretKey,
      domainName,
      selectedPlatform,
      activatedAt,
    });

    await newActivation.save();

    return res.status(201).json({
      message: "Plugin activated successfully.",
      activationId: newActivation._id,
    });
  } catch (error) {
    console.error("Activation error:", error);
    return res
      .status(500)
      .json({ error: "Server error. Could not activate plugin." });
  }
};

export const createBlogDraft = async (req, res) => {
  try {
    const blogData = {
      chatbotName: req.body.chatbotName,
      shortTitle: req.body.shortTitle,
      targetPlatform: req.body.targetPlatform,
      blogCategory: req.body.blogCategory,
      blogPostTone: req.body.blogPostTone,
      frontedUrl: req.body.frontedUrl,
      active: req.body.active === "true",
      addRelatedImage: req.body.addRelatedImage === "true",
      seoFriendly: req.body.seoFriendly === "true",
      relevantKeywords: req.body.relevantKeywords === "true",
      postSchedule: req.body.postSchedule === "true",
      scheduledDate: req.body.scheduledDate || null,
      status: req.body.active === "true" ? "published" : "draft",
      publishedAt: req.body.active === "true" ? new Date() : null,
    };
    if (req.file) {
      blogData.imageUrl = req.file.path;
      blogData.imagePublicId = req.file.filename;
    }

    const blog = new BlogAutomationModel(blogData);
    await blog.save();

    res.status(201).json({
      success: true,
      message: "Blog created successfully",
      data: blog,
    });
  } catch (error) {
    console.error("Create blog error:", error);
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create blog",
      errors: error.errors,
    });
  }
};

export const getAllBlogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.blogCategory = req.query.category;
    if (req.query.platform) filter.targetPlatform = req.query.platform;
    if (req.query.active !== undefined)
      filter.active = req.query.active === "true";

    // Search functionality
    if (req.query.search) {
      filter.$or = [
        { chatbotName: { $regex: req.query.search, $options: "i" } },
        { shortTitle: { $regex: req.query.search, $options: "i" } },
      ];
    }

    const blogs = await Blog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Blog.countDocuments(filter);

    res.json({
      success: true,
      data: blogs,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total,
        limit,
      },
    });
  } catch (error) {
    console.error("Get blogs error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch blogs",
    });
  }
};

export const blogController = {
  // CREATE - Create new blog

  // READ - Get all blogs with pagination and filters

  // READ - Get single blog by ID
  getBlogById: async (req, res) => {
    try {
      const blog = await Blog.findById(req.params.id);

      if (!blog) {
        return res.status(404).json({
          success: false,
          message: "Blog not found",
        });
      }

      res.json({
        success: true,
        data: blog,
      });
    } catch (error) {
      console.error("Get blog error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch blog",
      });
    }
  },

  // UPDATE - Update blog by ID
  updateBlog: async (req, res) => {
    try {
      const blog = await Blog.findById(req.params.id);

      if (!blog) {
        return res.status(404).json({
          success: false,
          message: "Blog not found",
        });
      }

      // Update blog data
      const updateData = {
        chatbotName: req.body.chatbotName || blog.chatbotName,
        shortTitle: req.body.shortTitle || blog.shortTitle,
        targetPlatform: req.body.targetPlatform || blog.targetPlatform,
        blogCategory: req.body.blogCategory || blog.blogCategory,
        blogPostTone: req.body.blogPostTone || blog.blogPostTone,
        frontedUrl: req.body.frontedUrl || blog.frontedUrl,
        active:
          req.body.active !== undefined
            ? req.body.active === "true"
            : blog.active,
        addRelatedImage:
          req.body.addRelatedImage !== undefined
            ? req.body.addRelatedImage === "true"
            : blog.addRelatedImage,
        seoFriendly:
          req.body.seoFriendly !== undefined
            ? req.body.seoFriendly === "true"
            : blog.seoFriendly,
        relevantKeywords:
          req.body.relevantKeywords !== undefined
            ? req.body.relevantKeywords === "true"
            : blog.relevantKeywords,
        postSchedule:
          req.body.postSchedule !== undefined
            ? req.body.postSchedule === "true"
            : blog.postSchedule,
        scheduledDate: req.body.scheduledDate || blog.scheduledDate,
      };

      // Handle image update
      if (req.file) {
        // Delete old image from Cloudinary if exists
        if (blog.imagePublicId) {
          await cloudinary.uploader.destroy(blog.imagePublicId);
        }
        updateData.imageUrl = req.file.path;
        updateData.imagePublicId = req.file.filename;
      }

      // Update status based on active flag
      if (updateData.active && blog.status === "draft") {
        updateData.status = "published";
        updateData.publishedAt = new Date();
      } else if (!updateData.active && blog.status === "published") {
        updateData.status = "draft";
        updateData.publishedAt = null;
      }

      const updatedBlog = await Blog.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      );

      res.json({
        success: true,
        message: "Blog updated successfully",
        data: updatedBlog,
      });
    } catch (error) {
      console.error("Update blog error:", error);
      res.status(400).json({
        success: false,
        message: error.message || "Failed to update blog",
        errors: error.errors,
      });
    }
  },

  // DELETE - Delete blog by ID
  deleteBlog: async (req, res) => {
    try {
      const blog = await Blog.findById(req.params.id);

      if (!blog) {
        return res.status(404).json({
          success: false,
          message: "Blog not found",
        });
      }

      // Delete image from Cloudinary if exists
      if (blog.imagePublicId) {
        await cloudinary.uploader.destroy(blog.imagePublicId);
      }

      await Blog.findByIdAndDelete(req.params.id);

      res.json({
        success: true,
        message: "Blog deleted successfully",
      });
    } catch (error) {
      console.error("Delete blog error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to delete blog",
      });
    }
  },

  // BULK DELETE - Delete multiple blogs
  bulkDeleteBlogs: async (req, res) => {
    try {
      const { ids } = req.body;

      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid blog IDs",
        });
      }

      // Get blogs to delete images from Cloudinary
      const blogs = await Blog.find({ _id: { $in: ids } });

      // Delete images from Cloudinary
      const deletePromises = blogs
        .filter((blog) => blog.imagePublicId)
        .map((blog) => cloudinary.uploader.destroy(blog.imagePublicId));

      await Promise.all(deletePromises);

      // Delete blogs from database
      const result = await Blog.deleteMany({ _id: { $in: ids } });

      res.json({
        success: true,
        message: `${result.deletedCount} blogs deleted successfully`,
      });
    } catch (error) {
      console.error("Bulk delete error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to delete blogs",
      });
    }
  },

  // GET STATISTICS
  getBlogStats: async (req, res) => {
    try {
      const stats = await Blog.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            published: {
              $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] },
            },
            drafts: { $sum: { $cond: [{ $eq: ["$status", "draft"] }, 1, 0] } },
            scheduled: {
              $sum: { $cond: [{ $eq: ["$status", "scheduled"] }, 1, 0] },
            },
          },
        },
      ]);

      const categoryStats = await Blog.aggregate([
        { $group: { _id: "$blogCategory", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]);

      res.json({
        success: true,
        data: {
          overview: stats[0] || {
            total: 0,
            published: 0,
            drafts: 0,
            scheduled: 0,
          },
          categories: categoryStats,
        },
      });
    } catch (error) {
      console.error("Get stats error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to fetch statistics",
      });
    }
  },
};

export default { blogController, activateBlogPlugin };
