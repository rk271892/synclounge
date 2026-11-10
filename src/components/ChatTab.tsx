/**
 * Real-Time Room Chat Component
 * With message bubbles, system notices, and clickable timestamp tags
 */

import React, { useState, useRef, useEffect } from 'react';
import { Send, Clock, Smile } from 'lucide-react';
import { ChatMessage } from '../types.ts';
import { formatTimestamp } from '../utils/syncMath.ts';

interface ChatTabProps {
  messages: ChatMessage[];
  currentUserId: string;
  currentTime: number;
  onSendMessage: (text: string, attachedTimestamp?: number) => void;
  onSeekToTimestamp: (seconds: number) => void;
}

export const ChatTab: React.FC<ChatTabProps> = ({
  messages,
  currentUserId,
  currentTime,
  onSendMessage,
  onSeekToTimestamp,
}) => {
  const [inputText, setInputText] = useState('');
  const [attachCurrentTime, setAttachCurrentTime] = useState(false);
  const [showQuickReactions, setShowQuickReactions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const quickMessages = ['😂', '🔥', 'This is so good!', 'Wait, what happened?', 'I love this scene'];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    onSendMessage(inputText.trim(), attachCurrentTime ? currentTime : undefined);
    setInputText('');
    setAttachCurrentTime(false);
  };

  const sendQuickMessage = (message: string) => {
    onSendMessage(message, attachCurrentTime ? currentTime : undefined);
    setShowQuickReactions(false);
    setAttachCurrentTime(false);
  };

  // Helper to render message text and turn timestamps like [01:23] into clickable buttons
  const renderMessageContent = (text: string) => {
    const timestampRegex = /\[(\d{1,2}:\d{2}(?::\d{2})?)\]/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = timestampRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }

      const timeStr = match[1];
      const timeParts = timeStr.split(':').map(Number);
      const totalSecs =
        timeParts.length === 3
          ? timeParts[0] * 3600 + timeParts[1] * 60 + timeParts[2]
          : timeParts[0] * 60 + timeParts[1];

      parts.push(
        <button
          key={`ts-${match.index}`}
          type="button"
          onClick={() => onSeekToTimestamp(totalSecs)}
          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-[11px] font-mono font-bold mx-0.5 transition cursor-pointer"
        >
          <Clock className="w-2.5 h-2.5 inline" />
          <span>{timeStr}</span>
        </button>
      );

      lastIndex = timestampRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 scrollbar-thin">
        {messages.map((msg) => {
          if (msg.isSystem) {
            return (
              <div key={msg.id} className="flex justify-center my-1.5">
                <span className="text-[11px] text-neutral-400 bg-neutral-900/80 px-2.5 py-1 rounded-full border border-white/5 font-medium text-center">
                  {msg.text}
                </span>
              </div>
            );
          }

          const isSelf = msg.senderId === currentUserId;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-[10px] font-bold text-neutral-400">
                  {isSelf ? 'You' : msg.senderName}
                </span>
                <span className="text-[9px] text-neutral-500">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <div
                className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed break-words shadow-sm ${
                  isSelf
                    ? 'bg-rose-500 text-white rounded-br-none'
                    : 'bg-neutral-800/90 text-neutral-200 border border-white/5 rounded-bl-none'
                }`}
              >
                {renderMessageContent(msg.text)}

                {/* Attached Video Timestamp Bookmark */}
                {typeof msg.attachedTimestamp === 'number' && (
                  <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onSeekToTimestamp(msg.attachedTimestamp!)}
                      className="flex items-center gap-1 text-[10px] font-mono font-bold bg-black/30 hover:bg-black/50 px-2 py-0.5 rounded transition cursor-pointer text-neutral-200"
                    >
                      <Clock className="w-3 h-3 text-rose-300" />
                      <span>Jump to {formatTimestamp(msg.attachedTimestamp)}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-neutral-900/80 border-t border-white/10 flex flex-col gap-2 backdrop-blur-md"
      >
        {/* Quick Tag Current Time Helper */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setAttachCurrentTime(!attachCurrentTime)}
            className={`text-[11px] font-medium flex items-center gap-1 px-2 py-0.5 rounded-lg transition cursor-pointer ${
              attachCurrentTime
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>Tag Video Time ({formatTimestamp(currentTime)})</span>
          </button>
          <button
            type="button"
            onClick={() => setShowQuickReactions((visible) => !visible)}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
              showQuickReactions
                ? 'border border-amber-500/30 bg-amber-500/15 text-amber-200'
                : 'text-neutral-400 hover:bg-white/5 hover:text-neutral-200'
            }`}
            aria-expanded={showQuickReactions}
            aria-label="Show quick messages"
          >
            <Smile className="h-3 w-3" />
            <span>Quick vibe</span>
          </button>
        </div>

        {showQuickReactions && (
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/5 bg-neutral-950/60 p-2">
            {quickMessages.map((message) => (
              <button
                key={message}
                type="button"
                onClick={() => sendQuickMessage(message)}
                className="rounded-full border border-white/10 bg-neutral-800 px-2.5 py-1.5 text-[11px] font-medium text-neutral-300 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 active:scale-95"
              >
                {message}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Type a message or react..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 bg-neutral-950 text-neutral-100 text-xs px-3 py-2.5 rounded-xl border border-white/10 focus:border-rose-500 outline-none placeholder:text-neutral-500"
          />

          <button
            type="submit"
            disabled={!inputText.trim()}
            className="p-2.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white rounded-xl transition flex items-center justify-center shadow-md shadow-rose-500/20 cursor-pointer"
            title="Send Message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
