// fork (local/patch_chat_layout.py, Hesham 19.11.2026: "open the reply and analysis in a new window"):
// ONE Ask Stock answer, full window. URL: chat/view?session=<id>&id=<message id>&n=<n-th answer>
import type React from 'react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { agentApi } from '../api/agent';
import type { ChatSessionMessage } from '../api/agent';

type Reply = { question: string; answer: string; when: string };

const ChatReplyView: React.FC = () => {
  const [params] = useSearchParams();
  const session = params.get('session') || '';
  const id = params.get('id') || '';
  const n = Number.parseInt(params.get('n') || '-1', 10);
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session) {
      setError('No conversation given.');
      return;
    }
    let alive = true;
    agentApi
      .getChatSessionMessages(session)
      .then((detail) => {
        if (!alive) return;
        const msgs: ChatSessionMessage[] = detail.messages || [];
        const answers = msgs.filter((m) => m.role === 'assistant');
        let answer = answers.find((m) => String(m.id) === id);
        if (!answer && n >= 0 && n < answers.length) answer = answers[n];
        if (!answer) answer = answers[answers.length - 1];
        if (!answer) {
          setError('This answer was not found - it may still be running. Reload in a moment.');
          return;
        }
        const question = msgs.slice(0, msgs.indexOf(answer)).reverse().find((m) => m.role === 'user');
        setReply({ question: question?.content || '', answer: answer.content, when: answer.created_at || '' });
        document.title = `${(question?.content || 'Answer').slice(0, 60)} · Ask Stock`;
      })
      .catch(() => {
        if (alive) setError('Could not load the conversation.');
      });
    return () => {
      alive = false;
    };
  }, [session, id, n]);

  return (
    <div className="mx-auto w-full max-w-[120rem] px-2 py-4 sm:px-6">
      {error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : !reply ? (
        <p className="text-sm text-muted-text">Loading...</p>
      ) : (
        <>
          <div className="mb-5 border-b border-white/8 pb-3">
            <p className="text-xs uppercase tracking-wider text-muted-text">
              Ask Stock · answer{reply.when ? ` · ${new Date(reply.when).toLocaleString('en-GB')}` : ''}
            </p>
            {reply.question ? <h1 className="mt-1 line-clamp-3 text-lg font-semibold text-foreground">{reply.question}</h1> : null}
          </div>
          <div className="chat-prose">
            <Markdown remarkPlugins={[remarkGfm]}>{reply.answer}</Markdown>
          </div>
        </>
      )}
    </div>
  );
};

export default ChatReplyView;
