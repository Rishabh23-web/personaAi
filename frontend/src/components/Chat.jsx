import React, { useState, useEffect, useRef } from 'react';
import { sendChatMessage } from '../api/backend';
import { Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const Chat = ({ activePersona }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const initializedPersona = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // When persona changes, fetch dynamic greeting
  useEffect(() => {
    if (initializedPersona.current !== activePersona) {
      initializedPersona.current = activePersona;
      
      const fetchGreeting = async () => {
        setMessages([]); // Clear chat
        setLoading(true);
        try {
          const aiResponse = await sendChatMessage("[SYSTEM_EVENT] The user has just joined the chat. Give a very short, highly authentic 1-sentence greeting to start the conversation naturally. Do not mention this system event.", activePersona);
          setMessages([{
            id: Date.now(),
            sender: 'ai',
            text: aiResponse,
            persona: activePersona
          }]);
        } catch (error) {
          console.error(error);
          setMessages([{
            id: Date.now(),
            sender: 'ai',
            text: "Hello! There was a connection issue.",
            persona: activePersona
          }]);
        } finally {
          setLoading(false);
        }
      };
      
      fetchGreeting();
    }
  }, [activePersona]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: input,
      persona: activePersona
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const aiResponse = await sendChatMessage(userMsg.text, activePersona);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'ai',
        text: aiResponse,
        persona: activePersona
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'ai',
        text: "Sorry, I'm having trouble connecting right now. Let's try again later.",
        persona: activePersona
      }]);
    } finally {
      setLoading(false);
    }
  };

  const onEnterPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  return (
    <div className="chat-container">
      <div className="messages-area">
        {messages.map((msg) => (
          <div key={msg.id} className={`message-wrapper ${msg.sender} ${msg.sender === 'ai' ? msg.persona : ''}`}>
            <div className={`avatar ${msg.sender === 'user' ? 'user-avatar' : `${msg.persona}-avatar`}`}>
              {msg.sender === 'user' ? 'U' : (
                msg.persona === 'hitesh' 
                  ? <img src="https://avatars.githubusercontent.com/u/11613311?v=4" alt="Hitesh" /> 
                  : <img src="https://avatars.githubusercontent.com/u/44976328?v=4" alt="Piyush" />
              )}
            </div>
            <div className="message-bubble">
              {msg.sender === 'ai' ? (
                <div className="markdown-body">
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                </div>
              ) : (
                msg.text
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className={`message-wrapper ai ${activePersona}`}>
            <div className={`avatar ${activePersona}-avatar`}>
              {activePersona === 'hitesh' 
                ? <img src="https://avatars.githubusercontent.com/u/11613311?v=4" alt="Hitesh" /> 
                : <img src="https://avatars.githubusercontent.com/u/44976328?v=4" alt="Piyush" />
              }
            </div>
            <div className="message-bubble">
              <div className="loading-dots">
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="input-area" onSubmit={handleSend}>
        <textarea 
          className="chat-input"
          placeholder={`Message ${activePersona === 'hitesh' ? 'Hitesh' : 'Piyush'}...`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onEnterPress}
          disabled={loading}
          rows={1}
        />
        <button 
          type="submit" 
          className="send-btn"
          disabled={!input.trim() || loading}
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
};

export default Chat;
