const express = require('express');
const router = express.Router();
const { generateQuiz } = require('../controllers/quizController');
const { rateLimiter } = require('../middleware/rateLimiter');

// Apply rate limiting to quiz generation
router.use('/generate-quiz', rateLimiter);

// Generate quiz endpoint
router.post('/generate-quiz', generateQuiz);

// Get supported quiz types
router.get('/quiz-types', (req, res) => {
  res.json({
    types: [
      { id: 'mcq', name: 'Multiple Choice Questions', description: 'Choose from multiple options' },
      { id: 'truefalse', name: 'True/False', description: 'Simple true or false questions' },
      { id: 'fillblanks', name: 'Fill in the Blanks', description: 'Complete the missing words' }
    ]
  });
});

module.exports = router;