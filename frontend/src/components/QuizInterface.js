import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const QuizInterface = () => {
  const { type } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userAnswers, setUserAnswers] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);

  const getTypeTitle = (type) => {
    switch(type) {
      case 'mcq': return 'Multiple Choice Questions';
      case 'truefalse': return 'True / False Questions';
      case 'fillblanks': return 'Fill in the Blanks';
      default: return 'Quiz';
    }
  };

  const generateQuestions = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic');
      return;
    }

    setLoading(true);
    setError('');
    setUserAnswers({});
    setIsSubmitted(false);
    setShowResults(false);
    
    try {
      const response = await axios.post('http://localhost:5000/api/generate-quiz', {
        topic: topic.trim(),
        type: type,
        count: 10
      });
      
      setQuestions(response.data.questions);
    } catch (err) {
      setError('Failed to generate questions. Please try again.');
      console.error('Error generating questions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      generateQuestions();
    }
  };

  const handleAnswerChange = (questionIndex, answer) => {
    setUserAnswers({
      ...userAnswers,
      [questionIndex]: answer
    });
  };

  const calculateScore = () => {
    let correctAnswers = 0;
    questions.forEach((question, index) => {
      const userAnswer = userAnswers[index];
      const correctAnswer = question.correctAnswer;

      if (type === 'mcq') {
        const correctLetter = correctAnswer.charAt(0).toUpperCase();
        if (userAnswer === correctLetter) {
          correctAnswers++;
        }
      } else if (type === 'truefalse') {
        if (userAnswer && userAnswer.toLowerCase() === correctAnswer.toLowerCase()) {
          correctAnswers++;
        }
      } else if (type === 'fillblanks') {
        if (userAnswer && userAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim()) {
          correctAnswers++;
        }
      }
    });

    return correctAnswers;
  };

  const handleSubmit = () => {
    const calculatedScore = calculateScore();
    setScore(calculatedScore);
    setIsSubmitted(true);
    setShowResults(true);
  };

  const resetQuiz = () => {
    setQuestions([]);
    setUserAnswers({});
    setIsSubmitted(false);
    setShowResults(false);
    setScore(0);
    setTopic('');
  };

  const isAnswered = (questionIndex) => {
    return userAnswers.hasOwnProperty(questionIndex) && userAnswers[questionIndex] !== '';
  };

  const allQuestionsAnswered = () => {
    return questions.every((_, index) => isAnswered(index));
  };

  const renderQuestion = (question, index) => {
    const isQuestionAnswered = isAnswered(index);
    const userAnswer = userAnswers[index];

    switch(type) {
      case 'mcq':
        return (
          <div key={index} className="question-card">
            <div className="question-title">
              <span className="question-number">{index + 1}.</span> {question.question}
            </div>
            <div className="question-options">
              {question.options.map((option, optIndex) => {
                const optionLetter = String.fromCharCode(65 + optIndex);
                const isSelected = userAnswer === optionLetter;
                const isCorrect = question.correctAnswer.charAt(0).toUpperCase() === optionLetter;
                
                return (
                  <div 
                    key={optIndex} 
                    className={`question-option ${isSelected ? 'selected' : ''} ${
                      showResults && isCorrect ? 'correct' : ''
                    } ${showResults && isSelected && !isCorrect ? 'incorrect' : ''}`}
                    onClick={() => !isSubmitted && handleAnswerChange(index, optionLetter)}
                    style={{ 
                      cursor: isSubmitted ? 'default' : 'pointer',
                      pointerEvents: isSubmitted ? 'none' : 'auto'
                    }}
                  >
                    {optionLetter}. {option}
                  </div>
                );
              })}
            </div>
            {showResults && (
              <div className="answer-feedback">
                <strong>Correct Answer:</strong> {question.correctAnswer}
                {isQuestionAnswered && (
                  <div className={`user-result ${userAnswer === question.correctAnswer.charAt(0) ? 'correct' : 'incorrect'}`}>
                    Your answer: {userAnswer} - {userAnswer === question.correctAnswer.charAt(0) ? '✓ Correct' : '✗ Incorrect'}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      
      case 'truefalse':
        return (
          <div key={index} className="question-card">
            <div className="question-title">
              <span className="question-number">{index + 1}.</span> {question.question}
            </div>
            <div className="question-options">
              {['True', 'False'].map((option) => {
                const isSelected = userAnswer === option;
                const isCorrect = question.correctAnswer === option;
                
                return (
                  <div 
                    key={option}
                    className={`question-option ${isSelected ? 'selected' : ''} ${
                      showResults && isCorrect ? 'correct' : ''
                    } ${showResults && isSelected && !isCorrect ? 'incorrect' : ''}`}
                    onClick={() => !isSubmitted && handleAnswerChange(index, option)}
                    style={{ 
                      cursor: isSubmitted ? 'default' : 'pointer',
                      pointerEvents: isSubmitted ? 'none' : 'auto'
                    }}
                  >
                    {option}
                  </div>
                );
              })}
            </div>
            {showResults && (
              <div className="answer-feedback">
                <strong>Correct Answer:</strong> {question.correctAnswer}
                {isQuestionAnswered && (
                  <div className={`user-result ${userAnswer === question.correctAnswer ? 'correct' : 'incorrect'}`}>
                    Your answer: {userAnswer} - {userAnswer === question.correctAnswer ? '✓ Correct' : '✗ Incorrect'}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      
      case 'fillblanks':
        return (
          <div key={index} className="question-card">
            <div className="question-title">
              <span className="question-number">{index + 1}.</span> {question.question}
            </div>
            <div className="fill-blank-container">
              <input
                type="text"
                className={`fill-blank-input ${showResults ? (
                  userAnswer && userAnswer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim() ? 'correct' : 'incorrect'
                ) : ''}`}
                placeholder="Type your answer here..."
                value={userAnswer || ''}
                onChange={(e) => !isSubmitted && handleAnswerChange(index, e.target.value)}
                disabled={isSubmitted}
              />
            </div>
            {showResults && (
              <div className="answer-feedback">
                <strong>Correct Answer:</strong> {question.correctAnswer}
                {isQuestionAnswered && (
                  <div className={`user-result ${
                    userAnswer && userAnswer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim() ? 'correct' : 'incorrect'
                  }`}>
                    Your answer: {userAnswer} - {
                      userAnswer && userAnswer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim() ? '✓ Correct' : '✗ Incorrect'
                    }
                  </div>
                )}
              </div>
            )}
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="quiz-interface">
      <button className="back-btn" onClick={() => navigate('/')}>
        <i className="fas fa-arrow-left me-2"></i>
        Back to Home
      </button>
      
      <div className="quiz-header">
        <h2 className="quiz-type-title">{getTypeTitle(type)}</h2>
        
        {!questions.length && (
          <div className="topic-input-container">
            <input
              type="text"
              className="topic-input"
              placeholder="Enter a topic (e.g., History, Science, Technology...)"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
            />
            
            <button 
              className="generate-btn"
              onClick={generateQuestions}
              disabled={loading || !topic.trim()}
            >
              {loading ? (
                <div className="loading-spinner"></div>
              ) : (
                <>
                  <i className="fas fa-magic me-2"></i>
                  Generate Quiz
                </>
              )}
            </button>
          </div>
        )}
        
        {error && (
          <div style={{color: '#dc3545', marginTop: '15px', fontWeight: 'bold'}}>
            {error}
          </div>
        )}
      </div>
      
      {questions.length > 0 && !showResults && (
        <div className="quiz-progress">
          <div className="progress-info">
            <h3>Quiz Topic: <em>{topic}</em></h3>
            <div className="progress-stats">
              Answered: {Object.keys(userAnswers).filter(key => userAnswers[key] !== '').length} / {questions.length}
            </div>
          </div>
        </div>
      )}

      {showResults && (
        <div className="results-container">
          <div className="score-card">
            <h2>Quiz Results</h2>
            <div className="score-display">
              <span className="score-number">{score}</span>
              <span className="score-total">/ {questions.length}</span>
            </div>
            <div className="score-percentage">
              {Math.round((score / questions.length) * 100)}% Score
            </div>
            <div className="score-message">
              {score === questions.length ? "🎉 Perfect! Excellent work!" :
               score >= questions.length * 0.8 ? "🌟 Great job! Well done!" :
               score >= questions.length * 0.6 ? "👍 Good effort! Keep practicing!" :
               "📚 Keep studying! You'll do better next time!"}
            </div>
            <button className="new-quiz-btn" onClick={resetQuiz}>
              Take New Quiz
            </button>
          </div>
        </div>
      )}
      
      {questions.length > 0 && (
        <div className="questions-container">
          {questions.map((question, index) => renderQuestion(question, index))}
          
          {!isSubmitted && questions.length > 0 && (
            <div className="submit-container">
              <button 
                className={`submit-btn ${allQuestionsAnswered() ? 'enabled' : 'disabled'}`}
                onClick={handleSubmit}
                disabled={!allQuestionsAnswered()}
              >
                <i className="fas fa-check me-2"></i>
                Submit Quiz ({Object.keys(userAnswers).filter(key => userAnswers[key] !== '').length}/{questions.length})
              </button>
              {!allQuestionsAnswered() && (
                <p className="submit-hint">Please answer all questions before submitting</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuizInterface;
