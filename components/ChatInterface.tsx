'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { signOut, useSession } from 'next-auth/react'
import { Button } from './ui/button'
import { Input } from './ui/input'

type Character = {
  id: string
  name: string
  description: string
  image: string
  basePrompt: string
  greetingText: string
}

type Message = {
  id: string
  content: string
  role: string
  createdAt: string
}

export default function ChatInterface() {
  const { data: session } = useSession()
  const [characters, setCharacters] = useState<Character[]>([])
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [pendingMessageId, setPendingMessageId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    fetch('/api/character')
      .then(res => res.json())
      .then(setCharacters)
      .catch(console.error)
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const selectCharacter = async (character: Character) => {
    setSelectedCharacter(character)
    try {
      const res = await fetch(`/api/character/${character.id}/message`)
      const msgs = await res.json()
      if (msgs.length === 0) {
        // Add greeting message if no conversation history
        const greetingMsg: Message = {
          id: 'greeting',
          content: character.greetingText,
          role: 'model',
          createdAt: new Date().toISOString()
        }
        setMessages([greetingMsg])
      } else {
        setMessages(msgs)
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error)
    }
  }

  const sendMessage = async () => {
    if (!selectedCharacter || !input.trim() || loading) return

    const userMessage = input.trim()
    setInput('')
    setLoading(true)

    // Add user message
    const userMsg: Message = {
      id: Date.now().toString(),
      content: userMessage,
      role: 'user',
      createdAt: new Date().toISOString()
    }

    // Add pending AI message
    const pendingId = (Date.now() + 1).toString()
    const pendingMsg: Message = {
      id: pendingId,
      content: '',
      role: 'model',
      createdAt: new Date().toISOString()
    }

    setMessages(prev => [...prev, userMsg, pendingMsg])
    setPendingMessageId(pendingId)

    try {
      const res = await fetch(`/api/character/${selectedCharacter.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: userMessage })
      })

      if (!res.ok) {
        throw new Error('Failed to send message')
      }

      const data = await res.json()

      // Update pending message with actual response
      setMessages(prev => prev.map(msg =>
        msg.id === pendingId
          ? { ...msg, content: data.message }
          : msg
      ))
    } catch (error) {
      console.error('Failed to send message:', error)
      // Remove pending message on error
      setMessages(prev => prev.filter(msg => msg.id !== pendingId))
    } finally {
      setLoading(false)
      setPendingMessageId(null)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900">
      {/* Characters Sidebar */}
      <div className="w-80 bg-blue-800/80 backdrop-blur-sm border-r border-blue-700/50 p-4 overflow-y-auto shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            Characters
          </h2>
          {session?.user && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut()}
              className="bg-red-700/80 backdrop-blur-sm border-red-400 hover:bg-red-600 transition-all duration-200 text-white"
            >
              Sign Out
            </Button>
          )}
        </div>
        <Link href="/admin/characters">
          <Button variant="outline" className="w-full mb-4 bg-blue-700/80 backdrop-blur-sm border-blue-400 hover:bg-blue-600 transition-all duration-200 text-white">
            ⚙️ Manage Characters
          </Button>
        </Link>
        <div className="space-y-3">
          {characters.map(char => (
            <div
              key={char.id}
              onClick={() => selectCharacter(char)}
              className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 transform hover:scale-105 ${
                selectedCharacter?.id === char.id
                  ? 'border-blue-400 bg-gradient-to-r from-blue-700 to-cyan-700 shadow-md ring-2 ring-blue-300'
                  : 'border-blue-600 hover:border-blue-400 hover:bg-gradient-to-r hover:from-blue-800 hover:to-blue-700 hover:shadow-md'
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <img
                    src={char.image}
                    alt={char.name}
                    className="w-14 h-14 rounded-full object-cover ring-2 ring-blue-300"
                  />
                  {selectedCharacter?.id === char.id && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-blue-800"></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">{char.name}</h3>
                  <p className="text-sm text-blue-200 truncate">{char.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedCharacter ? (
          <>
            {/* Character Header */}
            <div className="bg-blue-800/90 backdrop-blur-sm border-b border-blue-700/50 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <img
                      src={selectedCharacter.image}
                      alt={selectedCharacter.name}
                      className="w-12 h-12 rounded-full object-cover ring-2 ring-blue-300"
                    />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-blue-800"></div>
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-white">{selectedCharacter.name}</h1>
                    <p className="text-sm text-blue-200">{selectedCharacter.description}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    if (window.confirm('Are you sure you want to delete the chat history?')) {
                      try {
                        await fetch(`/api/character/${selectedCharacter.id}/message`, {
                          method: 'DELETE'
                        })
                        // Refresh messages - should show greeting again
                        const res = await fetch(`/api/character/${selectedCharacter.id}/message`)
                        const msgs = await res.json()
                        if (msgs.length === 0) {
                          const greetingMsg: Message = {
                            id: 'greeting',
                            content: selectedCharacter.greetingText,
                            role: 'model',
                            createdAt: new Date().toISOString()
                          }
                          setMessages([greetingMsg])
                        } else {
                          setMessages(msgs)
                        }
                      } catch (error) {
                        console.error('Failed to delete chat:', error)
                      }
                    }
                  }}
                  className="text-red-400 hover:text-red-300 hover:bg-red-900 border-red-500 hover:border-red-400"
                >
                  🗑️ Delete Chat
                </Button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gradient-to-b from-transparent to-blue-900/30">
              {messages.length === 0 && (
                <div className="text-center text-blue-300 mt-12">
                  <div className="text-6xl mb-4">💬</div>
                  <p className="text-lg">Start a conversation with {selectedCharacter.name}</p>
                </div>
              )}
              {messages.map((msg, index) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} group animate-in slide-in-from-bottom-2 duration-300`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl relative shadow-sm ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-br-md'
                        : 'bg-blue-700 border border-blue-600 text-white rounded-bl-md'
                    }`}
                  >
                    {msg.id === pendingMessageId ? (
                      <div className="flex items-center space-x-1">
                        <div className="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                    ) : (
                      <>
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        {msg.id !== 'greeting' && (
                          <button
                            onClick={async () => {
                              if (window.confirm('Delete this message?')) {
                                try {
                                  await fetch(`/api/character/${selectedCharacter!.id}/message/${msg.id}`, {
                                    method: 'DELETE'
                                  })
                                  setMessages(prev => prev.filter(m => m.id !== msg.id))
                                } catch (error) {
                                  console.error('Failed to delete message:', error)
                                }
                              }
                            }}
                            className={`absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white text-xs opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center hover:bg-red-600 hover:scale-110 shadow-lg`}
                          >
                            ×
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="bg-blue-800/90 backdrop-blur-sm border-t border-blue-700/50 p-4 shadow-lg">
              <div className="flex space-x-3 max-w-4xl mx-auto">
                <div className="flex-1 relative">
                  <Input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder={`Message ${selectedCharacter.name}...`}
                    className="pr-12 py-3 rounded-full border-2 border-blue-600 focus:border-blue-400 transition-colors bg-blue-900/50 text-white placeholder-blue-300"
                    disabled={loading}
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-blue-300">
                    💬
                  </div>
                </div>
                <Button
                  onClick={sendMessage}
                  disabled={loading || !input.trim()}
                  className="px-8 py-3 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 transition-all duration-200 transform hover:scale-105 shadow-lg"
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Sending...</span>
                    </div>
                  ) : (
                    'Send 🚀'
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-blue-900 to-indigo-900">
            <div className="text-center max-w-md">
              <div className="text-8xl mb-6 animate-bounce">🤖</div>
              <h2 className="text-3xl font-bold text-white mb-4 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Welcome to AI Chat
              </h2>
              <p className="text-blue-200 text-lg">Select a character from the sidebar to start your conversation</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}