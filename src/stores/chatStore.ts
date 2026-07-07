import { create } from 'zustand'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
  isStreaming?: boolean
}

export interface Conversation {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: number
}

interface ChatState {
  conversations: Conversation[]
  activeConversationId: string | null
  chatVisible: boolean
  chatWidth: number
  selectedModel: string

  toggleChat: () => void
  setChatWidth: (width: number) => void
  setSelectedModel: (model: string) => void
  createConversation: () => string
  addMessage: (conversationId: string, message: Omit<ChatMessage, 'id' | 'timestamp'>) => void
  updateMessage: (conversationId: string, messageId: string, content: string) => void
  setActiveConversation: (id: string) => void
  deleteConversation: (id: string) => void
  clearConversation: (id: string) => void
  getActiveConversation: () => Conversation | undefined
}

let msgCounter = 0

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  chatVisible: false,
  chatWidth: 400,
  selectedModel: 'llama-3.3-70b-versatile',

  toggleChat: () => set((s) => ({ chatVisible: !s.chatVisible })),

  setChatWidth: (width) => set({ chatWidth: Math.max(300, Math.min(width, 800)) }),

  setSelectedModel: (model) => set({ selectedModel: model }),

  createConversation: () => {
    const id = `conv-${Date.now()}`
    const conv: Conversation = {
      id,
      title: 'New Chat',
      messages: [],
      createdAt: Date.now(),
    }
    set((s) => ({
      conversations: [conv, ...s.conversations],
      activeConversationId: id,
      chatVisible: true,
    }))
    return id
  },

  addMessage: (conversationId, message) => {
    msgCounter++
    const fullMsg: ChatMessage = {
      ...message,
      id: `msg-${msgCounter}-${Date.now()}`,
      timestamp: Date.now(),
    }
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: [...c.messages, fullMsg],
              title:
                c.messages.length === 0 && message.role === 'user'
                  ? message.content.slice(0, 40) + (message.content.length > 40 ? '...' : '')
                  : c.title,
            }
          : c
      ),
    }))
  },

  updateMessage: (conversationId, messageId, content) => {
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: c.messages.map((m) => (m.id === messageId ? { ...m, content } : m)),
            }
          : c
      ),
    }))
  },

  setActiveConversation: (id) => set({ activeConversationId: id, chatVisible: true }),

  deleteConversation: (id) => {
    const { conversations, activeConversationId } = get()
    const filtered = conversations.filter((c) => c.id !== id)
    set({
      conversations: filtered,
      activeConversationId:
        activeConversationId === id ? filtered[0]?.id || null : activeConversationId,
    })
  },

  clearConversation: (id) => {
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === id ? { ...c, messages: [] } : c
      ),
    }))
  },

  getActiveConversation: () => {
    const { conversations, activeConversationId } = get()
    return conversations.find((c) => c.id === activeConversationId)
  },
}))
