/**
 * Democratic DJ Queue Component
 * Users add YouTube URLs to upvoted playlist with Vote to Skip (>50% majority rule)
 */

import React, { useState } from 'react';
import { Plus, ThumbsUp, Trash2, Play, FastForward, Music } from 'lucide-react';
import { QueueItem } from '../types.ts';
import { parseYouTubeVideoId } from '../utils/syncMath.ts';

interface QueueTabProps {
  queue: QueueItem[];
  skipVotes: string[];
  totalMembers: number;
  currentUserId: string;
  canControl: boolean;
  onAddToQueue: (item: { title: string; url: string; videoId: string; duration?: number }) => void;
  onUpvoteItem: (itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
  onPlayNow: (itemId: string) => void;
  onVoteSkip: () => void;
}

export const QueueTab: React.FC<QueueTabProps> = ({
  queue,
  skipVotes,
  totalMembers,
  currentUserId,
  canControl,
  onAddToQueue,
  onUpvoteItem,
  onRemoveItem,
  onPlayNow,
  onVoteSkip,
}) => {
  const [inputUrl, setInputUrl] = useState('');
  const [inputTitle, setInputTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasVotedSkip = skipVotes.includes(currentUserId);
  const skipVoteCount = skipVotes.length;
  const skipThreshold = Math.floor(totalMembers / 2) + 1;
  const skipPercent = totalMembers > 0 ? (skipVoteCount / totalMembers) * 100 : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const videoId = parseYouTubeVideoId(inputUrl);
    if (!videoId) {
      setErrorMsg('Please enter a valid YouTube video URL or 11-character video ID.');
      return;
    }

    setIsSubmitting(true);
    const title = inputTitle.trim() || `YouTube Track (${videoId})`;

    onAddToQueue({
      title,
      url: inputUrl.trim(),
      videoId,
      duration: 240,
    });

    setInputUrl('');
    setInputTitle('');
    setIsSubmitting(false);
  };

  return (
    <div className="flex flex-col h-full gap-3 p-3">
      {/* Vote to Skip Hero Action Card */}
      <div className="bg-neutral-900/90 border border-white/10 rounded-2xl p-3 shadow-lg flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-200">
            <FastForward className="w-4 h-4 text-rose-400" />
            <span>Democratic Vote to Skip</span>
          </div>
          <span className="text-xs font-mono font-bold text-rose-400">
            {skipVoteCount}/{totalMembers} votes ({skipThreshold} needed)
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-rose-500 to-pink-500 h-full transition-all duration-300"
            style={{ width: `${Math.min(100, skipPercent)}%` }}
          />
        </div>

        <button
          type="button"
          onClick={onVoteSkip}
          className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            hasVotedSkip
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
              : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-100 border border-white/5'
          }`}
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>{hasVotedSkip ? 'Retract Vote to Skip' : 'Vote to Skip Video'}</span>
        </button>
      </div>

      {/* Add to Queue Input Form */}
      <form onSubmit={handleAdd} className="flex flex-col gap-2 bg-neutral-900/60 p-2.5 rounded-2xl border border-white/10">
        <span className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-rose-400" />
          <span>Add Video to Party Queue</span>
        </span>

        <input
          type="text"
          placeholder="Paste YouTube link (e.g. youtube.com/watch?v=...)"
          value={inputUrl}
          onChange={(e) => {
            setInputUrl(e.target.value);
            setErrorMsg(null);
          }}
          className="w-full bg-neutral-950 text-neutral-100 text-xs px-3 py-2 rounded-xl border border-white/10 focus:border-rose-500 outline-none placeholder:text-neutral-500"
        />

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Custom title (optional)"
            value={inputTitle}
            onChange={(e) => setInputTitle(e.target.value)}
            className="flex-1 bg-neutral-950 text-neutral-100 text-xs px-3 py-2 rounded-xl border border-white/10 focus:border-rose-500 outline-none placeholder:text-neutral-500"
          />

          <button
            type="submit"
            disabled={!inputUrl.trim() || isSubmitting}
            className="px-4 py-2 bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-md shadow-rose-500/20 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {errorMsg && (
          <span className="text-[11px] text-rose-400 mt-0.5">{errorMsg}</span>
        )}
      </form>

      {/* Queue Items List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
        {queue.length === 0 ? (
          <div className="h-44 rounded-2xl border border-dashed border-white/10 flex flex-col items-center justify-center text-center p-4 text-neutral-400">
            <Music className="w-8 h-8 mb-2 text-neutral-600" />
            <p className="text-xs font-medium">The party queue is currently empty.</p>
            <span className="text-[11px] text-neutral-400 mt-1">Paste any YouTube URL above to queue the next track!</span>
          </div>
        ) : (
          queue.map((item, index) => {
            const hasUpvoted = item.votes.includes(currentUserId);
            return (
              <div
                key={item.id}
                className="bg-neutral-900/80 hover:bg-neutral-900 border border-white/5 hover:border-white/15 p-2.5 rounded-xl transition flex items-center justify-between gap-3 group"
              >
                {/* Number & Info */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="text-xs font-mono font-bold text-neutral-400 w-4">
                    #{index + 1}
                  </span>

                  {/* Thumbnail */}
                  <img
                    src={`https://img.youtube.com/vi/${item.videoId}/default.jpg`}
                    alt={item.title}
                    className="w-12 h-9 object-cover rounded-lg bg-neutral-950 flex-shrink-0 border border-white/5"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />

                  <div className="min-w-0 flex-1">
                    <h5 className="text-xs font-semibold text-neutral-200 truncate" title={item.title}>
                      {item.title}
                    </h5>
                    <span className="text-[10px] text-neutral-400 block truncate">
                      Added by {item.addedBy}
                    </span>
                  </div>
                </div>

                {/* Actions: Upvote & Play */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {/* Upvote Button */}
                  <button
                    type="button"
                    onClick={() => onUpvoteItem(item.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                      hasUpvoted
                        ? 'bg-rose-500 text-white shadow-sm shadow-rose-500/30'
                        : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-700'
                    }`}
                    title="Upvote track"
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span>{item.votes.length}</span>
                  </button>

                  {/* Play Now Button */}
                  {canControl && (
                    <button
                      type="button"
                      onClick={() => onPlayNow(item.id)}
                      className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition cursor-pointer"
                      title="Play track now"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Remove Button */}
                  {canControl && (
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 transition cursor-pointer"
                      title="Remove from queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
