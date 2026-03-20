# 💬 ChatApp - Real-Time Chat Application

A modern web application for real-time messaging with support for chat rooms, file and image sharing, built with the latest web technologies.

---

## ✨ Key Features

* 🔐 **Secure Authentication**: Sign up and log in with password encryption using bcryptjs
* 💬 **Real-Time Messaging**: Instant messaging using WebSocket
* 🏠 **Chat Rooms**: Create and manage multiple chat rooms
* 👥 **User Management**: Display users and their online status
* 📸 **File & Image Sharing**: Upload and share files and images
* ⌨️ **Typing Indicator**: See when other users are typing
* 🔒 **Security**: Protection using Helmet and Rate Limiting
* 🔄 **Real-Time Sync**: Instant updates for messages and user status

---

## 🛠️ Technology Stack

### Backend

* **Express.js** - Web framework
* **Socket.io** - Real-time communication
* **MongoDB** - NoSQL database
* **Mongoose** - Data modeling
* **JWT** - Authentication
* **bcryptjs** - Password hashing
* **Multer** - File uploads
* **Zod** - Validation
* **Helmet** - Security
* **CORS** - Cross-origin support

### Frontend

* **React 19** - UI library
* **Vite** - Build tool
* **Socket.io Client** - Real-time connection
* **CSS** - Styling

---

## 📋 Requirements

* Node.js (v14 or higher)
* npm or yarn
* MongoDB (local or cloud)

---

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ChatApp
```

### 2. Environment Configuration

<details>
<summary><b>Backend .env</b></summary>

Create a `.env` file in the `Backend` folder:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/chatapp
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=your-secret-key-here
UPLOAD_DIR=./uploads
```

</details>

<details>
<summary><b>Frontend .env (Optional)</b></summary>

Create a `.env` file in the `Frontend/client` folder if needed:

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

</details>

### 3. Run Backend

```bash
cd Backend
npm install
npm start
```

Server runs at: `http://localhost:5000`

### 4. Run Frontend

```bash
cd Frontend/client
npm install
npm run dev
```

App runs at: `http://localhost:5173`

---

## 📁 Project Structure

### Backend

```
Backend/
├── app.js                 # Express app setup
├── index.js               # Entry point
├── server.js              # HTTP & Socket.io setup
├── package.json
│
├── controllers/           # Business logic
│   ├── authController.js
│   ├── userController.js
│   ├── roomController.js
│   └── uploadController.js
│
├── models/                # Database models
│   ├── User.js
│   ├── Room.js
│   └── Message.js
│
├── routes/                # API routes
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── roomRoutes.js
│   └── uploadRoutes.js
│
├── middlewares/
│   └── authMiddleware.js
│
├── socket/
│   └── socket.js
│
├── utils/
│   ├── config.js
│   ├── jwt.js
│   └── seedRooms.js
│
└── uploads/
```

### Frontend

```
Frontend/client/
├── package.json
├── vite.config.js
├── eslint.config.js
│
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    │
    ├── pages/
    │   ├── LoginPage.jsx
    │   ├── RegisterPage.jsx
    │   └── ChatPage.jsx
    │
    ├── components/
    │   ├── Chat/
    │   │   └── ChatWindow.jsx
    │   └── Sidebar/
    │       ├── RoomsList.jsx
    │       └── UsersList.jsx
    │
    ├── hooks/
    │   └── useAuth.js
    │
    └── assets/
```

---

## 🔌 API Endpoints

### Authentication

```
POST   /auth/register    - Register user
POST   /auth/login       - Login user
```

### Users

```
GET    /users
GET    /users/:id
PUT    /users/:id
```

### Rooms

```
GET    /rooms
POST   /rooms
GET    /rooms/:id
PUT    /rooms/:id
DELETE /rooms/:id
```

### Upload

```
POST   /upload
```

---

## 🔄 Socket.io Events

### Client → Server

```javascript
'sendMessage'
'typing'
'userOnline'
'userOffline'
```

### Server → Client

```javascript
'receiveMessage'
'userTyping'
'usersUpdated'
'onlineUsers'
```

---

## 🔐 Security Features

* JWT authentication
* Password hashing (bcryptjs)
* Rate limiting
* CORS protection
* Helmet security headers

---

## 📝 Environment Variables

| Variable      | Description  | Example                                        |
| ------------- | ------------ | ---------------------------------------------- |
| PORT          | Server port  | 5000                                           |
| MONGODB_URI   | Database URL | mongodb://localhost:27017/chatapp              |
| CLIENT_ORIGIN | Frontend URL | [http://localhost:5173](http://localhost:5173) |
| JWT_SECRET    | Secret key   | your-secret-key                                |
| UPLOAD_DIR    | Upload path  | ./uploads                                      |

---

## 🐛 Troubleshooting

**MongoDB not connecting**
→ Make sure MongoDB is running and URI is correct

**Frontend can't reach backend**
→ Check `.env` variables

**Socket.io not working**
→ Make sure port 5000 is free

---

## 📚 Commands

### Backend

```bash
npm start
npm run dev
```

### Frontend

```bash
npm run dev
npm run build
npm run preview
npm run lint
```

---

## 🤝 Contributing

1. Fork the project
2. Create a branch (`feature/YourFeature`)
3. Commit changes
4. Push to GitHub
5. Open a Pull Request

---

## 📄 License

ISC License (see LICENSE file)

---

## 📞 Support

* Open an issue
* Contact via email

---

## 🚀 Future Enhancements

* Message search
* Private chats & groups
* Emojis
* Notifications
* Voice/video calls
* Dark mode
* Mobile app

---

**Last Updated:** March 2026
**Status:** 🟢 Active Development