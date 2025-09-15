import { createServer } from 'http'
import { Server } from 'socket.io'
import next from 'next'

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = process.env.PORT || 5000

const app = next({ dev, hostname, port })
const handler = app.getRequestHandler()

app.prepare().then(() => {
  const httpServer = createServer(handler)
  
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.SOCKET_ORIGIN || `http://localhost:${port}`,
      methods: ["GET", "POST"]
    }
  })

  // Socket.IO event handling
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id)

    // Join thread for real-time messaging
    socket.on('join-thread', (threadId) => {
      socket.join(threadId)
      console.log(`User ${socket.id} joined thread ${threadId}`)
    })

    // Handle new messages
    socket.on('send-message', (data) => {
      const { threadId, message } = data
      // Broadcast to all users in the thread
      socket.to(threadId).emit('new-message', message)
    })

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id)
    })
  })

  httpServer
    .once('error', (err) => {
      console.error(err)
      process.exit(1)
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`)
    })
})