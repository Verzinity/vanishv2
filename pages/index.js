import { useState, useEffect } from 'react'

export default function Home() {
  const [token, setToken] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const [user, setUser] = useState(null)
  const [guilds, setGuilds] = useState([])
  const [selectedGuild, setSelectedGuild] = useState(null)
  const [channels, setChannels] = useState([])
  const [selectedChannel, setSelectedChannel] = useState('')
  const [message, setMessage] = useState('')
  const [console, setConsole] = useState([])
  const [stats, setStats] = useState({
    commands: 0,
    messages: 0,
    nitro: 0,
    giveaways: 0
  })

  // Load token from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('discord_token')
    if (saved) {
      setToken(saved)
      connect(saved)
    }
  }, [])

  const addLog = (text, type = 'info') => {
    setConsole(prev => [...prev, { text, type, time: new Date().toLocaleTimeString() }])
  }

  const connect = async (tkn = token) => {
    try {
      const res = await fetch('/api/discord', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tkn, command: 'getUser' })
      })
      const data = await res.json()
      
      if (data.success) {
        setUser(data.user)
        setIsConnected(true)
        localStorage.setItem('discord_token', tkn)
        addLog(`Connected as ${data.user.username}#${data.user.discriminator}`, 'success')
        loadGuilds(tkn)
      } else {
        addLog('Failed to connect - Invalid token', 'error')
      }
    } catch (err) {
      addLog(`Connection error: ${err.message}`, 'error')
    }
  }

  const loadGuilds = async (tkn = token) => {
    try {
      const res = await fetch('/api/discord', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tkn, command: 'getGuilds' })
      })
      const data = await res.json()
      if (data.success) {
        setGuilds(data.guilds)
        addLog(`Loaded ${data.guilds.length} servers`, 'success')
      }
    } catch (err) {
      addLog(`Failed to load servers: ${err.message}`, 'error')
    }
  }

  const sendMessage = async () => {
    if (!selectedChannel || !message) {
      addLog('Select a channel and enter a message', 'warning')
      return
    }

    try {
      const res = await fetch('/api/discord', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          command: 'sendMessage',
          channelId: selectedChannel,
          params: { message }
        })
      })
      const data = await res.json()
      
      if (data.success) {
        addLog(`Message sent: "${message}"`, 'success')
        setMessage('')
        setStats(prev => ({ ...prev, messages: prev.messages + 1, commands: prev.commands + 1 }))
      } else {
        addLog('Failed to send message', 'error')
      }
    } catch (err) {
      addLog(`Error: ${err.message}`, 'error')
    }
  }

  const purgeMessages = async (amount = 100) => {
    if (!selectedChannel) {
      addLog('Select a channel first', 'warning')
      return
    }

    try {
      // Get messages
      const res = await fetch('/api/discord', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          command: 'getMessages',
          channelId: selectedChannel
        })
      })
      const data = await res.json()
      
      if (data.success) {
        const myMessages = data.messages.filter(m => m.author.id === user.id).slice(0, amount)
        const messageIds = myMessages.map(m => m.id)
        
        // Delete them
        await fetch('/api/discord', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token,
            command: 'deleteMessages',
            channelId: selectedChannel,
            params: { messageIds }
          })
        })
        
        addLog(`Purged ${messageIds.length} messages`, 'success')
        setStats(prev => ({ ...prev, commands: prev.commands + 1 }))
      }
    } catch (err) {
      addLog(`Purge failed: ${err.message}`, 'error')
    }
  }

  const spamChannel = async () => {
    if (!selectedChannel) {
      addLog('Select a channel first', 'warning')
      return
    }

    const spamMsg = prompt('Enter message to spam:')
    const count = parseInt(prompt('How many times?', '10'))
    
    if (!spamMsg || !count) return

    addLog(`Spamming ${count} messages...`, 'info')
    
    for (let i = 0; i < count; i++) {
      await fetch('/api/discord', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          command: 'sendMessage',
          channelId: selectedChannel,
          params: { message: spamMsg }
        })
      })
      await new Promise(r => setTimeout(r, 1000)) // 1s delay
    }
    
    addLog(`Spam complete - ${count} messages sent`, 'success')
    setStats(prev => ({ ...prev, messages: prev.messages + count, commands: prev.commands + 1 }))
  }

  return (
    <div style={{fontFamily: 'Inter, sans-serif', minHeight: '100vh'}}>
      <style jsx global>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          background: linear-gradient(135deg, #0a0014 0%, #1a0033 50%, #0a0014 100%);
          color: #ffffff;
        }
      `}</style>

      {/* Header */}
      <header style={{
        background: 'rgba(168, 85, 247, 0.08)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(168, 85, 247, 0.15)',
        borderRadius: '16px',
        padding: '24px',
        margin: '20px',
        boxShadow: '0 8px 32px rgba(168, 85, 247, 0.2)'
      }}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px'}}>
          <div>
            <h1 style={{
              fontSize: '36px',
              fontWeight: '900',
              background: 'linear-gradient(135deg, #a855f7, #06b6d4)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>
              VANISH SELFBOT V2
            </h1>
            <p style={{color: '#a78bfa', marginTop: '8px'}}>
              {isConnected && user ? `${user.username}#${user.discriminator}` : 'Not connected'}
            </p>
          </div>
          <div style={{
            background: isConnected ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
            padding: '8px 16px',
            borderRadius: '8px',
            border: isConnected ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)'
          }}>
            <span style={{fontSize: '12px', color: isConnected ? '#10b981' : '#ef4444'}}>
              ● {isConnected ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
        </div>
      </header>

      <main style={{padding: '20px', maxWidth: '1400px', margin: '0 auto'}}>
        
        {/* Connection Panel */}
        {!isConnected && (
          <div style={{
            background: 'rgba(168, 85, 247, 0.08)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(168, 85, 247, 0.15)',
            borderRadius: '16px',
            padding: '24px',
            marginBottom: '20px'
          }}>
            <h2 style={{fontSize: '24px', marginBottom: '16px', color: '#a855f7'}}>🔐 Connect</h2>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Enter your Discord token..."
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid rgba(168, 85, 247, 0.3)',
                borderRadius: '8px',
                color: 'white',
                fontSize: '14px',
                marginBottom: '12px'
              }}
            />
            <button
              onClick={() => connect()}
              style={{
                background: 'linear-gradient(135deg, #a855f7, #c084fc)',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 24px',
                color: 'white',
                fontWeight: '700',
                cursor: 'pointer',
                width: '100%'
              }}
            >
              Connect
            </button>
          </div>
        )}

        {isConnected && (
          <>
            {/* Stats */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
              marginBottom: '20px'
            }}>
              {[
                {label: 'Commands', value: stats.commands, color: '#a855f7'},
                {label: 'Messages', value: stats.messages, color: '#06b6d4'},
                {label: 'Servers', value: guilds.length, color: '#10b981'},
                {label: 'Giveaways', value: stats.giveaways, color: '#f59e0b'}
              ].map(stat => (
                <div key={stat.label} style={{
                  background: 'rgba(0,0,0,0.3)',
                  padding: '20px',
                  borderRadius: '12px',
                  border: `1px solid ${stat.color}40`
                }}>
                  <div style={{fontSize: '32px', fontWeight: '900', color: stat.color}}>{stat.value}</div>
                  <div style={{fontSize: '14px', color: '#a78bfa', marginTop: '4px'}}>{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Control Panel */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
              gap: '20px',
              marginBottom: '20px'
            }}>
              
              {/* Message Sender */}
              <div style={{
                background: 'rgba(168, 85, 247, 0.08)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(168, 85, 247, 0.15)',
                borderRadius: '16px',
                padding: '20px'
              }}>
                <h3 style={{color: '#a855f7', marginBottom: '16px'}}>💬 Send Message</h3>
                <input
                  type="text"
                  value={selectedChannel}
                  onChange={(e) => setSelectedChannel(e.target.value)}
                  placeholder="Channel ID"
                  style={{
                    width: '100%',
                    padding: '10px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid rgba(168, 85, 247, 0.3)',
                    borderRadius: '8px',
                    color: 'white',
                    marginBottom: '12px'
                  }}
                />
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Message..."
                  style={{
                    width: '100%',
                    padding: '10px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid rgba(168, 85, 247, 0.3)',
                    borderRadius: '8px',
                    color: 'white',
                    minHeight: '80px',
                    marginBottom: '12px',
                    resize: 'vertical'
                  }}
                />
                <button
                  onClick={sendMessage}
                  style={{
                    background: 'linear-gradient(135deg, #a855f7, #c084fc)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px',
                    color: 'white',
                    fontWeight: '700',
                    cursor: 'pointer',
                    width: '100%'
                  }}
                >
                  Send
                </button>
              </div>

              {/* Quick Actions */}
              <div style={{
                background: 'rgba(168, 85, 247, 0.08)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(168, 85, 247, 0.15)',
                borderRadius: '16px',
                padding: '20px'
              }}>
                <h3 style={{color: '#06b6d4', marginBottom: '16px'}}>⚡ Quick Actions</h3>
                <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
                  <button
                    onClick={() => purgeMessages(100)}
                    style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '8px',
                      padding: '10px',
                      color: '#ef4444',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Purge Messages
                  </button>
                  <button
                    onClick={spamChannel}
                    style={{
                      background: 'rgba(245, 158, 11, 0.2)',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      borderRadius: '8px',
                      padding: '10px',
                      color: '#f59e0b',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Spam Channel
                  </button>
                </div>
              </div>
            </div>

            {/* Console */}
            <div style={{
              background: 'rgba(0, 0, 0, 0.5)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(168, 85, 247, 0.15)',
              borderRadius: '16px',
              padding: '20px',
              maxHeight: '300px',
              overflowY: 'auto'
            }}>
              <h3 style={{color: '#a855f7', marginBottom: '16px'}}>📟 Console</h3>
              {console.map((log, i) => (
                <div key={i} style={{
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  padding: '4px 0',
                  color: log.type === 'error' ? '#ef4444' : log.type === 'success' ? '#10b981' : log.type === 'warning' ? '#f59e0b' : '#a78bfa'
                }}>
                  [{log.time}] {log.text}
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
