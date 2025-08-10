const validateQuizRequest = (req, res, next) => {
  const { topic, type, count } = req.body;
  const errors = [];

  // Validate topic
  if (!topic || typeof topic !== 'string' || topic.trim().length < 2) {
    errors.push('Topic must be a string with at least 2 characters');
  }

  // Validate type
  const validTypes = ['mcq', 'truefalse', 'fillblanks'];
  if (!type || !validTypes.includes(type)) {
    errors.push(`Type must be one of: ${validTypes.join(', ')}`);
  }

  // Validate count
  if (count && (typeof count !== 'number' || count < 1 || count > 20)) {
    errors.push('Count must be a number between 1 and 20');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  next();
};

module.exports = {
  validateQuizRequest
};