const axios = require('axios');

const generateQuiz = async (req, res) => {
  try {
    const { topic, type, count = 10 } = req.body;

    // Validate input
    if (!topic || !type) {
      return res.status(400).json({
        error: 'Missing required fields: topic and type are required'
      });
    }

    if (count > 20) {
      return res.status(400).json({
        error: 'Maximum 20 questions allowed per request'
      });
    }

    const validTypes = ['mcq', 'truefalse', 'fillblanks'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        error: `Invalid quiz type. Supported types: ${validTypes.join(', ')}`
      });
    }

    console.log(`Generating ${type} quiz for topic: ${topic}`);

    // Generate prompt based on quiz type
    const prompt = createPrompt(topic, type, count);
    console.log('Generated prompt:', prompt);

    // Make API call to chatbot
    const chatbotResponse = await callChatbotAPI(prompt);
    console.log('Chatbot response:', chatbotResponse);
    
    // Parse and format the response
    const questions = parseQuestions(chatbotResponse, type);
    console.log('Parsed questions:', questions);

    if (!questions || questions.length === 0) {
      throw new Error('No questions could be generated from the API response');
    }

    res.json({
      success: true,
      topic,
      type,
      count: questions.length,
      questions
    });

  } catch (error) {
    console.error('Error generating quiz:', error);
    res.status(500).json({
      error: 'Failed to generate quiz questions',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

const createPrompt = (topic, type, count) => {
  const basePrompt = `Generate ${count} high-quality quiz questions about "${topic}".`;
  
  switch (type) {
    case 'mcq':
      return `${basePrompt} Format each question as:
Question: [question text]
A) [option 1]
B) [option 2] 
C) [option 3]
D) [option 4]
Correct Answer: [A/B/C/D]

Make sure each question has exactly 4 options and is educational and clear. Separate each question with "---".`;

    case 'truefalse':
      return `${basePrompt} Format each question as:
Question: [true or false statement]
Correct Answer: [True/False]

Make sure each statement can be clearly answered as true or false. Separate each question with "---".`;

    case 'fillblanks':
      return `${basePrompt} Create fill-in-the-blank questions. Format each question as:
Question: [sentence with _______ where words should be filled in]
Correct Answer: [the missing word or words]

Examples:
Question: The capital of France is _______.
Correct Answer: Paris

Question: Water boils at _______ degrees Celsius.
Correct Answer: 100

Make sure to use _______ to indicate where words should be filled in. Keep answers simple and clear. Separate each question with "---".`;

    default:
      return basePrompt;
  }
};

const callChatbotAPI = async (prompt) => {
  try {
    console.log('Making API call to:', process.env.CHATBOT_API_URL);
    console.log('Using model:', process.env.CHATBOT_MODEL);
    
    const response = await axios.post(
      process.env.CHATBOT_API_URL,
      {
        model: process.env.CHATBOT_MODEL,
        messages: [
          {
            role: "system",
            content: "You are a helpful quiz generator. Generate educational quiz questions in the exact format requested. Be precise and follow the formatting instructions exactly. For fill-in-the-blank questions, use _______ to indicate blanks and provide simple, clear answers."
          },
          {
            role: "user", 
            content: prompt
          }
        ],
        max_tokens: 2000,
        temperature: 0.7
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.CHATBOT_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000 // 30 second timeout
      }
    );

    const content = response.data.choices[0]?.message?.content || '';
    console.log('Raw API response content:', content);
    return content;
  } catch (error) {
    console.error('Chatbot API Error:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
    throw new Error(`Failed to communicate with chatbot API: ${error.message}`);
  }
};

const parseQuestions = (response, type) => {
  try {
    console.log(`Parsing ${type} questions from response:`, response.substring(0, 200) + '...');
    
    if (!response || response.trim().length === 0) {
      console.error('Empty response from API');
      return [];
    }

    const questionBlocks = response.split('---').filter(block => block.trim());
    console.log(`Found ${questionBlocks.length} question blocks`);
    
    const questions = [];

    for (let i = 0; i < questionBlocks.length; i++) {
      const block = questionBlocks[i].trim();
      console.log(`Processing block ${i + 1}:`, block.substring(0, 100) + '...');
      
      const question = parseQuestionBlock(block, type);
      if (question) {
        questions.push(question);
        console.log(`Successfully parsed question ${i + 1}:`, question);
      } else {
        console.log(`Failed to parse block ${i + 1}`);
      }
    }

    return questions;
  } catch (error) {
    console.error('Error parsing questions:', error);
    return [];
  }
};

const parseQuestionBlock = (block, type) => {
  try {
    switch (type) {
      case 'mcq':
        return parseMCQ(block);
      case 'truefalse':
        return parseTrueFalse(block);
      case 'fillblanks':
        return parseFillBlanks(block);
      default:
        return null;
    }
  } catch (error) {
    console.error('Error parsing question block:', error);
    return null;
  }
};

const parseMCQ = (block) => {
  const lines = block.split('\n').filter(line => line.trim());
  
  const questionLine = lines.find(line => line.toLowerCase().includes('question:'));
  if (!questionLine) return null;

  const question = questionLine.replace(/question:\s*/i, '').trim();
  
  const options = [];
  const optionRegex = /^[A-D]\)\s*(.+)$/;
  
  for (const line of lines) {
    const match = line.trim().match(optionRegex);
    if (match) {
      options.push(match[1].trim());
    }
  }

  const correctAnswerLine = lines.find(line => line.toLowerCase().includes('correct answer:'));
  if (!correctAnswerLine) return null;

  const correctAnswer = correctAnswerLine.replace(/correct answer:\s*/i, '').trim();

  if (options.length !== 4) return null;

  return {
    question,
    options,
    correctAnswer: `${correctAnswer}) ${options[correctAnswer.charCodeAt(0) - 65] || correctAnswer}`
  };
};

const parseTrueFalse = (block) => {
  const lines = block.split('\n').filter(line => line.trim());
  
  const questionLine = lines.find(line => line.toLowerCase().includes('question:'));
  if (!questionLine) return null;

  const question = questionLine.replace(/question:\s*/i, '').trim();
  
  const correctAnswerLine = lines.find(line => line.toLowerCase().includes('correct answer:'));
  if (!correctAnswerLine) return null;

  const correctAnswer = correctAnswerLine.replace(/correct answer:\s*/i, '').trim();

  return {
    question,
    correctAnswer
  };
};

const parseFillBlanks = (block) => {
  console.log('Parsing fill-in-the-blank block:', block);
  
  const lines = block.split('\n').filter(line => line.trim());
  
  // More flexible question detection
  const questionLine = lines.find(line => 
    line.toLowerCase().includes('question:') || 
    line.includes('_______') ||
    (lines.indexOf(line) === 0 && !line.toLowerCase().includes('correct answer:'))
  );
  
  if (!questionLine) {
    console.log('No question line found in fill-blanks block');
    return null;
  }

  let question = questionLine.replace(/question:\s*/i, '').trim();
  
  // If question doesn't contain blanks, skip
  if (!question.includes('_______')) {
    console.log('Question does not contain blanks (_______), skipping');
    return null;
  }
  
  const correctAnswerLine = lines.find(line => line.toLowerCase().includes('correct answer:'));
  
  if (!correctAnswerLine) {
    console.log('No correct answer line found in fill-blanks block');
    return null;
  }

  const correctAnswer = correctAnswerLine.replace(/correct answer:\s*/i, '').trim();

  if (!correctAnswer) {
    console.log('Empty correct answer found');
    return null;
  }

  console.log('Successfully parsed fill-blanks question:', { question, correctAnswer });

  return {
    question,
    correctAnswer
  };
};

module.exports = {
  generateQuiz
};
