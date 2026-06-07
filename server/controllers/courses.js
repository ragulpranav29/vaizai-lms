const Course = require('../models/Course');
const Chapter = require('../models/Chapter');
const Lesson = require('../models/Lesson');
const Review = require('../models/Review');
const { ErrorResponse } = require('../middleware/errorHandler');
const logger = require('../config/logger');

// @desc    Get all courses with search, filters, pagination, and sorting
// @route   GET /api/courses
// @access  Public
exports.getCourses = async (req, res, next) => {
  try {
    let query;

    // Copy req.query
    const reqQuery = { ...req.query };

    // Fields to exclude from filtering matching
    const removeFields = ['select', 'sort', 'page', 'limit', 'search'];
    removeFields.forEach(param => delete reqQuery[param]);

    // Create query string
    let queryStr = JSON.stringify(reqQuery);

    // Create operators ($gt, $gte, etc.)
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

    // Parsing query config
    let finalQuery = JSON.parse(queryStr);

    // If myCourses flag is set and user is authenticated (e.g. instructor or admin)
    if (req.query.myCourses === 'true' && req.user) {
      finalQuery.instructor = req.user.id;
      // If a specific status is provided in query, use it; otherwise allow any status (draft & published)
      if (req.query.status) {
        finalQuery.status = req.query.status;
      } else {
        delete finalQuery.status;
      }
    } else {
      // Standard public query defaults to published courses
      finalQuery.status = 'published';
    }

    // 1. Text Search matching
    if (req.query.search) {
      finalQuery.$text = { $search: req.query.search };
    }

    query = Course.find(finalQuery).populate({
      path: 'instructor',
      select: 'name avatar email'
    });

    // 2. Select Fields
    if (req.query.select) {
      const fields = req.query.select.split(',').join(' ');
      query = query.select(fields);
    }

    // 3. Sorting
    if (req.query.sort) {
      const sortBy = req.query.sort.split(',').join(' ');
      query = query.sort(sortBy);
    } else {
      query = query.sort('-createdAt');
    }

    // 4. Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 12;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Course.countDocuments(finalQuery);

    query = query.skip(startIndex).limit(limit);

    // Executing query
    const courses = await query;

    // Pagination result
    const pagination = {};

    if (endIndex < total) {
      pagination.next = { page: page + 1, limit };
    }

    if (startIndex > 0) {
      pagination.prev = { page: page - 1, limit };
    }

    res.status(200).json({
      success: true,
      count: courses.length,
      total,
      pagination,
      data: courses
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single course details
// @route   GET /api/courses/:id
// @access  Public
exports.getCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate({
        path: 'instructor',
        select: 'name avatar email'
      })
      .populate({
        path: 'chapters',
        options: { sort: { order: 1 } },
        populate: {
          path: 'lessons',
          options: { sort: { order: 1 } },
          select: 'title description videoUrl duration freePreview order'
        }
      });

    if (!course) {
      return next(new ErrorResponse(`Course not found with id ${req.params.id}`, 404));
    }

    // Fetch review comments
    const reviews = await Review.find({ course: course._id }).populate({
      path: 'student',
      select: 'name avatar'
    }).limit(10);

    res.status(200).json({
      success: true,
      data: course,
      reviews
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new course
// @route   POST /api/courses
// @access  Private (Instructor / Admin)
exports.createCourse = async (req, res, next) => {
  try {
    // Add instructor user context
    req.body.instructor = req.user.id;

    const course = await Course.create(req.body);

    logger.info(`Course created successfully: ${course.title} by instructor ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: course
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update course details
// @route   PUT /api/courses/:id
// @access  Private (Instructor / Admin)
exports.updateCourse = async (req, res, next) => {
  try {
    let course = await Course.findById(req.params.id);

    if (!course) {
      return next(new ErrorResponse(`Course not found with id ${req.params.id}`, 404));
    }

    // Check ownership (Super Admins can bypass check)
    if (course.instructor.toString() !== req.user.id && req.user.role !== 'superadmin') {
      return next(new ErrorResponse('Not authorized to edit this course.', 403));
    }

    course = await Course.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    logger.info(`Course updated successfully: ${course.title}`);

    res.status(200).json({
      success: true,
      data: course
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete course
// @route   DELETE /api/courses/:id
// @access  Private (Instructor / Admin)
exports.deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return next(new ErrorResponse(`Course not found with id ${req.params.id}`, 404));
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'superadmin') {
      return next(new ErrorResponse('Not authorized to delete this course.', 403));
    }

    // Clean up linked chapters and lessons
    await Lesson.deleteMany({ course: course._id });
    await Chapter.deleteMany({ course: course._id });
    await Course.findByIdAndDelete(req.params.id);

    logger.info(`Course deleted successfully: ${course.title}`);

    res.status(200).json({
      success: true,
      message: 'Course and related lessons deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add Chapter to Course
// @route   POST /api/courses/:id/chapters
// @access  Private (Instructor / Admin)
exports.addChapter = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return next(new ErrorResponse(`Course not found with id ${req.params.id}`, 404));
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'superadmin') {
      return next(new ErrorResponse('Not authorized to modify this course.', 403));
    }

    const { title, order } = req.body;
    const chapter = await Chapter.create({
      title,
      course: course._id,
      order: order || course.chapters.length
    });

    course.chapters.push(chapter._id);
    await course.save();

    res.status(201).json({
      success: true,
      data: chapter
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add Lesson to Chapter
// @route   POST /api/courses/:id/chapters/:chapterId/lessons
// @access  Private (Instructor / Admin)
exports.addLesson = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return next(new ErrorResponse(`Course not found with id ${req.params.id}`, 404));
    }

    const chapter = await Chapter.findById(req.params.chapterId);
    if (!chapter) {
      return next(new ErrorResponse(`Chapter not found with id ${req.params.chapterId}`, 404));
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'superadmin') {
      return next(new ErrorResponse('Not authorized to modify this course.', 403));
    }

    const { title, description, videoUrl, duration, order, freePreview } = req.body;
    const lesson = await Lesson.create({
      title,
      description,
      videoUrl,
      duration,
      chapter: chapter._id,
      course: course._id,
      order: order || chapter.lessons.length,
      freePreview: freePreview || false
    });

    chapter.lessons.push(lesson._id);
    await chapter.save();

    // Recalculate total course duration
    const lessons = await Lesson.find({ course: course._id });
    course.duration = lessons.reduce((total, les) => total + (les.duration || 0), 0);
    await course.save();

    res.status(201).json({
      success: true,
      data: lesson
    });
  } catch (error) {
    next(error);
  }
};
