import React from 'react';
import { useNavigate } from 'react-router-dom';

const HomePage = () => {
  const navigate = useNavigate();

  const handleQuizTypeSelect = (type) => {
    navigate(`/quiz/${type}`);
  };

  return (
    <div className="homepage-container">
      <h1 className="quiz-title">Quiz Generator</h1>
      <div className="quiz-options-container">
        <div 
          className="quiz-option-card mcq" 
          onClick={() => handleQuizTypeSelect('mcq')}
        >
          <i className="fas fa-list-ul mb-3" style={{fontSize: '3rem'}}></i>
          <div>Multiple Choice Questions</div>
          <div style={{fontSize: '1rem', marginTop: '10px', opacity: 0.9}}>
            Choose from multiple options
          </div>
        </div>
        
        <div 
          className="quiz-option-card truefalse" 
          onClick={() => handleQuizTypeSelect('truefalse')}
        >
          <i className="fas fa-check-double mb-3" style={{fontSize: '3rem'}}></i>
          <div>True / False</div>
          <div style={{fontSize: '1rem', marginTop: '10px', opacity: 0.9}}>
            Simple true or false questions
          </div>
        </div>
        
        <div 
          className="quiz-option-card fillblanks" 
          onClick={() => handleQuizTypeSelect('fillblanks')}
        >
          <i className="fas fa-edit mb-3" style={{fontSize: '3rem'}}></i>
          <div>Fill in the Blanks</div>
          <div style={{fontSize: '1rem', marginTop: '10px', opacity: 0.9}}>
            Complete the missing words
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
