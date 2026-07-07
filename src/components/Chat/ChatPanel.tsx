import { useState, useRef, useEffect } from 'react'
import {
  Send,
  Sparkles,
  User,
  Copy,
  Check,
  Plus,
  Trash2,
  MessageSquare,
  ChevronDown,
  X,
  Bot,
} from 'lucide-react'
import { useChatStore } from '../../stores/chatStore'
import { useEditorStore } from '../../stores/editorStore'
import { useFileStore } from '../../stores/fileStore'
import type { ChatMessage } from '../../stores/chatStore'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import './chat.css'

const MODELS = [
  { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', provider: 'Groq' },
  { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B', provider: 'Groq' },
  { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', provider: 'Groq' },
  { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'Google' },
  { id: 'claude-sonnet-4', name: 'Claude Sonnet 4', provider: 'Anthropic' },
  { id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI' },
]

export function ChatPanel() {
  const {
    conversations,
    activeConversationId,
    selectedModel,
    setSelectedModel,
    createConversation,
    addMessage,
    setActiveConversation,
    deleteConversation,
    toggleChat,
  } = useChatStore()

  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [showModelDropdown, setShowModelDropdown] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [pendingAction, setPendingAction] = useState<{ actionId: string; toolName: string; args: any } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const activeConv = conversations.find((c) => c.id === activeConversationId)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [activeConv?.messages])

  useEffect(() => {
    const unsubChunk = window.electronAPI.onChatStreamChunk(({ conversationId, text }) => {
      setIsThinking(false)
      const { conversations, updateMessage } = useChatStore.getState()
      const conv = conversations.find((c) => c.id === conversationId)
      if (conv) {
        const lastMsg = conv.messages[conv.messages.length - 1]
        if (lastMsg && lastMsg.role === 'assistant') {
          updateMessage(conversationId, lastMsg.id, lastMsg.content + text)
        }
      }
    })

    const unsubEnd = window.electronAPI.onChatStreamEnd(({ conversationId }) => {
      setIsThinking(false)
    })

    const unsubAction = window.electronAPI.onActionApprovalRequested((data) => {
      setPendingAction(data)
      setIsThinking(false)
      scrollToBottom()
    })

    return () => {
      unsubChunk()
      unsubEnd()
      unsubAction()
    }
  }, [])

  const handleActionDecision = (approved: boolean) => {
    if (!pendingAction) return
    window.electronAPI.sendActionApprovalResponse(pendingAction.actionId, approved)
    setPendingAction(null)
    setIsThinking(true)
  }

  const handleSend = async () => {
    const trimmed = input.trim()
    if (!trimmed) return

    if (trimmed === '/clear') {
      if (activeConversationId) {
        useChatStore.getState().clearConversation(activeConversationId)
      }
      setInput('')
      return
    }

    let convId = activeConversationId
    if (!convId) {
      convId = createConversation()
    }

    if (trimmed === '/help') {
      addMessage(convId, { role: 'user', content: trimmed })
      setInput('')
      const helpText = `### Available Commands\n\n| Command | Description |\n| :--- | :--- |\n| \`/clear\` | Clears the current chat history |\n| \`/help\` | Shows this help message |\n\n*More commands coming soon!*`
      addMessage(convId, { role: 'assistant', content: helpText, isStreaming: false })
      return
    }

    const { openFiles, activeFilePath } = useEditorStore.getState()
    const activeFile = openFiles.find((f) => f.path === activeFilePath)
    const { rootPath } = useFileStore.getState()

    const context = {
      rootPath: rootPath || undefined,
      activeFile: activeFile
        ? {
            path: activeFile.path,
            content: activeFile.content.slice(0, 20000), // Cap at 20k chars
          }
        : undefined,
    }

    addMessage(convId, { role: 'user', content: trimmed })
    setInput('')
    setIsThinking(true)

    addMessage(convId, { role: 'assistant', content: '', isStreaming: true })
    window.electronAPI.sendChatMessage(trimmed, selectedModel, convId, context)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const selectedModelInfo = MODELS.find((m) => m.id === selectedModel) || MODELS[0]

  return (
    <div className="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-left">
          <Sparkles size={16} className="chat-logo" />
          <span className="chat-title">Spark AI</span>
        </div>
        <div className="chat-header-actions">
          <button
            className="chat-action-btn"
            onClick={() => setShowHistory(!showHistory)}
            title="Chat History"
          >
            <MessageSquare size={14} />
          </button>
          <button
            className="chat-action-btn"
            onClick={() => createConversation()}
            title="New Chat"
          >
            <Plus size={14} />
          </button>
          <button className="chat-action-btn" onClick={toggleChat} title="Close">
            <X size={14} />
          </button>
        </div>
      </div>

      {/* History Sidebar */}
      {showHistory && (
        <div className="chat-history">
          <div className="chat-history-header">
            <span>Conversations</span>
          </div>
          {conversations.length === 0 ? (
            <div className="chat-history-empty">No conversations yet</div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`chat-history-item ${conv.id === activeConversationId ? 'active' : ''}`}
                onClick={() => {
                  setActiveConversation(conv.id)
                  setShowHistory(false)
                }}
              >
                <MessageSquare size={12} />
                <span className="truncate">{conv.title}</span>
                <button
                  className="chat-history-delete"
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteConversation(conv.id)
                  }}
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Messages */}
      <div className="chat-messages">
        {!activeConv || activeConv.messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">
              <Sparkles size={40} strokeWidth={1.2} />
            </div>
            <h3>How can I help?</h3>
            <p>Ask me anything about your code, or let me help you build something new.</p>
            <div className="chat-suggestions">
              {[
                'Explain this codebase',
                'Find bugs in my code',
                'Write unit tests',
                'Refactor for performance',
              ].map((s) => (
                <button
                  key={s}
                  className="chat-suggestion"
                  onClick={() => {
                    setInput(s)
                    inputRef.current?.focus()
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          activeConv.messages.map((msg) => <ChatBubble key={msg.id} message={msg} />)
        )}

        {isThinking && (
          <div className="chat-bubble assistant">
            <div className="chat-avatar assistant-avatar">
              <Bot size={14} />
            </div>
            <div className="chat-bubble-content">
              <div className="thinking-indicator">
                <span className="thinking-dot" />
                <span className="thinking-dot" />
                <span className="thinking-dot" />
              </div>
            </div>
          </div>
        )}

        {pendingAction && (
          <div className="chat-action-card">
            <div className="action-card-header">
              <Bot size={14} className="text-blue-400" />
              <span>Action Approval Required</span>
            </div>
            <div className="action-card-body">
              {pendingAction.toolName === 'edit_file' && (
                <>
                  <div className="action-label">Edit File: <code>{pendingAction.args.path}</code></div>
                  {pendingAction.args.diffHunks ? (
                    <div className="action-diff-preview">
                      {pendingAction.args.diffHunks.map((hunk: any, i: number) => (
                        <pre key={i} className={`diff-hunk ${hunk.added ? 'diff-added' : hunk.removed ? 'diff-removed' : 'diff-unchanged'}`}>
                          {hunk.value}
                        </pre>
                      ))}
                    </div>
                  ) : (
                    <pre className="action-preview">{pendingAction.args.content.slice(0, 300)}{pendingAction.args.content.length > 300 ? '\n...' : ''}</pre>
                  )}
                </>
              )}
              {pendingAction.toolName === 'run_terminal_command' && (
                <>
                  <div className="action-label">Run Command:</div>
                  <pre className="action-preview">{pendingAction.args.command}</pre>
                </>
              )}
            </div>
            <div className="action-card-footer">
              <button className="btn-approve" onClick={() => handleActionDecision(true)}>
                <Check size={14} /> Approve
              </button>
              <button className="btn-reject" onClick={() => handleActionDecision(false)}>
                <X size={14} /> Reject
              </button>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <div className="chat-model-selector" onClick={() => setShowModelDropdown(!showModelDropdown)}>
          <Sparkles size={12} />
          <span>{selectedModelInfo.name}</span>
          <ChevronDown size={12} />

          {showModelDropdown && (
            <div className="model-dropdown" onClick={(e) => e.stopPropagation()}>
              {MODELS.map((model) => (
                <div
                  key={model.id}
                  className={`model-option ${model.id === selectedModel ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedModel(model.id)
                    setShowModelDropdown(false)
                  }}
                >
                  <span className="model-name">{model.name}</span>
                  <span className="model-provider">{model.provider}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="chat-input-wrapper">
          <textarea
            ref={inputRef}
            className="chat-input"
            placeholder="Ask Spark AI..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />
          <button
            className={`chat-send-btn ${input.trim() ? 'active' : ''}`}
            onClick={handleSend}
            disabled={!input.trim() || isThinking}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleApply = (text: string) => {
    window.dispatchEvent(new CustomEvent('apply-code', { detail: text }))
  }

  const isUser = message.role === 'user'

  return (
    <div className={`chat-bubble ${isUser ? 'user' : 'assistant'}`}>
      <div className={`chat-avatar ${isUser ? 'user-avatar' : 'assistant-avatar'}`}>
        {isUser ? <User size={14} /> : <Bot size={14} />}
      </div>
      <div className="chat-bubble-content">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            code({ node, inline, className, children, ...props }: any) {
              const match = /language-(\w+)/.exec(className || '')
              const code = String(children).replace(/\n$/, '')
              return !inline ? (
                <div className="chat-code-block">
                  <div className="code-block-header">
                    <span className="code-block-lang">{match?.[1] || 'text'}</span>
                    <div className="code-block-actions" style={{ display: 'flex', gap: '8px' }}>
                      <button className="code-block-copy" onClick={() => handleApply(code)} style={{ background: 'rgba(56, 139, 253, 0.15)', color: '#58a6ff' }}>
                        <Check size={12} /> Apply
                      </button>
                      <button className="code-block-copy" onClick={() => handleCopy(code)}>
                        {copied ? <Check size={12} /> : <Copy size={12} />}
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                  <SyntaxHighlighter
                    {...props}
                    style={vscDarkPlus as any}
                    language={match?.[1] || 'text'}
                    PreTag="div"
                    className="code-block-content"
                    customStyle={{ margin: 0, padding: '12px', background: 'transparent' }}
                  >
                    {code}
                  </SyntaxHighlighter>
                </div>
              ) : (
                <code {...props} className="inline-code">
                  {children}
                </code>
              )
            }
          }}
        >
          {message.content}
        </ReactMarkdown>
      </div>
    </div>
  )
}

// End of ChatPanel
