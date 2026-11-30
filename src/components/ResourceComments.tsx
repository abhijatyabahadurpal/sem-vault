import { useCallback, useEffect, useState } from 'react';
import {
  MessageSquare,
  Send,
  Trash2,
  CornerDownRight,
  Reply,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

type Comment = {
  id: string;
  resource_id: string;
  user_id: string;
  author_name: string;
  content: string;
  parent_id: string | null;
  created_at: string;
};

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export function ResourceComments({ resourceId, session, onAuth }: { resourceId: string; session: Session | null; onAuth: () => void }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('resource_comments')
      .select('id, resource_id, user_id, author_name, content, parent_id, created_at')
      .eq('resource_id', resourceId)
      .order('created_at', { ascending: true });
    setComments((data ?? []) as Comment[]);
    setLoading(false);
  }, [resourceId]);

  useEffect(() => { void load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!session) { onAuth(); return; }
    if (!text.trim() || submitting) return;
    setSubmitting(true);
    const name = author.trim() || (session.user.email?.split('@')[0] ?? 'Anonymous');
    const { data, error } = await supabase.from('resource_comments')
      .insert({ resource_id: resourceId, user_id: session.user.id, author_name: name, content: text.trim() })
      .select('id, resource_id, user_id, author_name, content, parent_id, created_at').maybeSingle();
    setSubmitting(false);
    if (!error && data) {
      setComments((prev) => [...prev, data as Comment]);
      setText('');
    }
  }

  async function submitReply(parentId: string) {
    if (!session) { onAuth(); return; }
    if (!replyText.trim()) return;
    const name = author.trim() || (session.user.email?.split('@')[0] ?? 'Anonymous');
    const { data, error } = await supabase.from('resource_comments')
      .insert({ resource_id: resourceId, user_id: session.user.id, author_name: name, content: replyText.trim(), parent_id: parentId })
      .select('id, resource_id, user_id, author_name, content, parent_id, created_at').maybeSingle();
    if (!error && data) {
      setComments((prev) => [...prev, data as Comment]);
      setReplyText('');
      setReplyTo(null);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from('resource_comments').delete().eq('id', id);
    if (!error) setComments((prev) => prev.filter((c) => c.id !== id && c.parent_id !== id));
  }

  const roots = comments.filter((c) => !c.parent_id);
  const childrenOf = (id: string) => comments.filter((c) => c.parent_id === id);

  return (
    <div className="mt-5 border-t border-ink-100 pt-4">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] font-800 text-ink-400 mb-3">
        <MessageSquare className="w-3.5 h-3.5" /> Discussion ({comments.length})
      </div>

      <form onSubmit={submit} className="mb-4 space-y-2">
        <input
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Your name (optional)"
          className="w-full rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2 text-xs outline-none focus:border-brand-400"
        />
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask a question about this resource…"
            rows={2}
            className="flex-1 rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-3 py-2 text-xs outline-none focus:border-brand-400 resize-none"
          />
          <button type="submit" disabled={submitting || !text.trim()} className="rounded-xl bg-ink-900 text-white px-3 py-2 text-xs font-800 hover:bg-ink-800 disabled:opacity-40 transition-colors inline-flex items-center gap-1.5 shrink-0">
            <Send className="w-3.5 h-3.5" /> Post
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-xs text-ink-400">Loading comments…</p>
      ) : roots.length === 0 ? (
        <p className="text-xs text-ink-400 italic">No questions yet. Start the conversation.</p>
      ) : (
        <div className="space-y-3 max-h-64 overflow-y-auto scrollbar-thin">
          {roots.map((c) => {
            const isMine = session?.user.id === c.user_id;
            const replies = childrenOf(c.id);
            return (
              <div key={c.id} className="animate-fade-in">
                <div className="rounded-xl bg-white/50 dark:bg-white/5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-800 text-brand-700 dark:text-brand-300">{c.author_name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-ink-400">{fmtDate(c.created_at)}</span>
                      {isMine && (
                        <button onClick={() => void remove(c.id)} className="text-ink-300 hover:text-rose-500 transition-colors" aria-label="Delete comment">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-ink-600 dark:text-ink-300 mt-1.5 leading-relaxed">{c.content}</p>
                  <button onClick={() => setReplyTo(replyTo === c.id ? null : c.id)} className="mt-2 inline-flex items-center gap-1 text-[10px] font-700 text-ink-400 hover:text-brand-600 transition-colors">
                    <Reply className="w-3 h-3" /> Reply
                  </button>
                </div>
                {replies.map((r) => (
                  <div key={r.id} className="ml-6 mt-2 rounded-xl bg-ink-50 dark:bg-white/5 p-2.5 animate-slide-up">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-800 text-brand-700 dark:text-brand-300 inline-flex items-center gap-1">
                        <CornerDownRight className="w-3 h-3 text-ink-400" /> {r.author_name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-ink-400">{fmtDate(r.created_at)}</span>
                        {session?.user.id === r.user_id && (
                          <button onClick={() => void remove(r.id)} className="text-ink-300 hover:text-rose-500 transition-colors" aria-label="Delete reply">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-ink-600 dark:text-ink-300 mt-1.5 leading-relaxed">{r.content}</p>
                  </div>
                ))}
                {replyTo === c.id && (
                  <div className="ml-6 mt-2 flex items-end gap-2 animate-slide-up">
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply…"
                      rows={1}
                      className="flex-1 rounded-xl border border-ink-200 bg-white/70 dark:bg-white/10 px-2.5 py-2 text-xs outline-none focus:border-brand-400 resize-none"
                    />
                    <button onClick={() => void submitReply(c.id)} disabled={!replyText.trim()} className="rounded-xl bg-ink-900 text-white px-2.5 py-2 text-xs font-800 hover:bg-ink-800 disabled:opacity-40 transition-colors inline-flex items-center gap-1 shrink-0">
                      <Send className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
