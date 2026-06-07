const { OpenAI } = require('openai');
const logger = require('./logger');

const apiKey = process.env.OPENAI_API_KEY;

let openai;

if (!apiKey || apiKey.startsWith('sk-proj-mock')) {
  logger.warn('OpenAI API Key is unconfigured or mock. AI Doubt Assistant will run in simulated development mode.');
  openai = {
    chat: {
      completions: {
        create: async (params) => {
          logger.info('[MOCK] OpenAI Chat Completion Called: %O', params);
          const userQuery = params.messages[params.messages.length - 1].content;
          
          let responseText = `This is a mock AI Tutor response to your query: "${userQuery}". To enable real answers, configure a valid OPENAI_API_KEY in server/.env.`;
          
          if (userQuery.toLowerCase().includes('hello') || userQuery.toLowerCase().includes('hi')) {
            responseText = "Hello! I am your AI Doubt Assistant. How can I help you learn today? Ask me any questions about the course content, lessons, or assignments!";
          } else if (userQuery.toLowerCase().includes('react')) {
            responseText = "React is a popular JavaScript library for building user interfaces. Key concepts include Components, Props, State, and Hooks (like useState and useEffect). How can I clarify these react basics for you?";
          }
          
          return {
            choices: [
              {
                message: {
                  role: 'assistant',
                  content: responseText
                }
              }
            ]
          };
        }
      }
    }
  };
} else {
  openai = new OpenAI({ apiKey });
}

module.exports = openai;
