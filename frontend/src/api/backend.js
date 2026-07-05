import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';



export const sendChatMessage = async (message, persona) => {
  try {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_URL}/chat`, {
      prompt: message,
      persona: persona
    }, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    return response.data.reply;
  } catch (error) {
    console.error('Error sending chat message:', error);
    throw new Error('Failed to get response from persona');
  }
};
