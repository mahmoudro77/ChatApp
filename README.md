# ChatApp

Arabic and English documentation for the same project is provided below.

---

## English

### Overview

ChatApp is a real-time full-stack chat application built with:

- Backend: Node.js + Express + Socket.IO + MongoDB
- Frontend: React + Vite

The app supports public rooms, private chats, online/offline presence, typing indicators, file uploads, and message states in private chats (sent/delivered/read).

### Current Features

- User registration and login using JWT.
- Automatic seeding of public rooms on first run (Room 1, Room 2, Room 3).
- Create or fetch a private room between two users.
- Real-time text, image, and file messaging.
- Live presence updates.
- Typing indicator events.
- Message state tracking in private chats: sent -> delivered -> read.
- Incremental loading (pagination) for older messages.
- Attachment upload support for image/*, application/pdf, and text/* up to 10MB.
- Basic security via Helmet, CORS, Rate Limiting, and Zod validation.

### Tech Stack

Backend:

- express
- socket.io
- mongoose
- jsonwebtoken
- bcryptjs
- multer
- zod
- helmet
- express-rate-limit
- cors

Frontend:

- react
- vite
- socket.io-client
- react-icons

### Project Structure

```text
ChatApp/
├─ Backend/
│  ├─ index.js
│  ├─ app.js
│  ├─ server.js
│  ├─ controllers/
│  ├─ middlewares/
│  ├─ models/
│  ├─ routes/
│  ├─ socket/
│  ├─ utils/
│  └─ uploads/
└─ Frontend/
   └─ client/
      ├─ src/components/
      ├─ src/hooks/
      ├─ src/pages/
      └─ ...
```

### Requirements

- Node.js 18+
- npm
- MongoDB (local or Atlas)

### Environment Setup

Create a .env file inside Backend:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/chatapp
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=change_this_secret
UPLOAD_DIR=uploads
```

Notes:

- MONGODB_URI is required for server startup.
- If JWT_SECRET is missing, a development fallback value is used.
- The frontend currently uses a hardcoded API base URL: http://localhost:5000.

### Local Run

1) Start Backend

```bash
cd Backend
npm install
npm start
```

2) Start Frontend

```bash
cd Frontend/client
npm install
npm run dev
```

Default URLs:

- Backend: http://localhost:5000
- Frontend: http://localhost:5173

### REST API

Auth:

- POST /api/auth/register
- POST /api/auth/login

Users:

- GET /api/users/me
- GET /api/users/users

Rooms:

- GET /api/rooms
- GET /api/rooms/private/:otherUserId
- GET /api/rooms/:roomId/messages?limit=20&before=<ISO_DATE>

Uploads:

- POST /api/uploads
  - Content-Type: multipart/form-data
  - Field name: file

### Socket.IO Events

Client -> Server:

- joinRoom { roomId }
- typing { roomId, isTyping }
- sendMessage { roomId, type, text?, mediaUrl?, mediaName?, clientMessageId? }
- markDelivered { roomId, messageId }
- markRead { roomId, messageId? }

Server -> Client:

- presenceUpdate
- typing
- messageAccepted
- receiveMessage
- messageStatusUpdated
- messageError

### Security and Limits

- JWT for REST and socket authentication.
- bcrypt hashing for passwords.
- Helmet for secure headers.
- Global API rate limit: 500 requests / 15 minutes.
- Auth route rate limit: 30 requests / 15 minutes.
- Internal socket rate limiting for message sending and typing events.
- File type and upload size constraints (up to 10MB).

### Useful Commands

Backend:

- npm start

Frontend:

- npm run dev
- npm run build
- npm run preview
- npm run lint

### Development Notes

- Backend/server.js is a backward-compatible entrypoint that forwards to Backend/index.js.
- Public rooms are auto-seeded when missing.
- delivered/read states are actively used for private chats.

### Suggested Next Improvements

- Move API and socket URLs to frontend environment variables using VITE_*.
- Add unit and integration tests.
- Improve end-user error feedback in UI.
- Add message search and richer notification flows.

---

## العربية

### نظرة عامة

ChatApp هو تطبيق دردشة لحظي Full-Stack مبني باستخدام:

- Backend: Node.js + Express + Socket.IO + MongoDB
- Frontend: React + Vite

يدعم التطبيق الغرف العامة والمحادثات الخاصة، حالة التواجد (Online/Offline)، مؤشرات الكتابة، رفع الملفات، وحالات الرسائل في الخاص (sent/delivered/read).

### المزايا الحالية

- تسجيل مستخدم جديد وتسجيل الدخول باستخدام JWT.
- إنشاء غرف عامة تلقائيا عند أول تشغيل (Room 1, Room 2, Room 3).
- إنشاء أو جلب غرفة خاصة بين مستخدمين.
- إرسال رسائل نصية وصور وملفات لحظيا.
- عرض حالة التواجد وتحديثها فوريا.
- مؤشر الكتابة أثناء الكتابة.
- تتبع حالة الرسائل في المحادثات الخاصة: sent ثم delivered ثم read.
- جلب الرسائل بشكل تدريجي (Pagination) للرسائل الأقدم.
- رفع مرفقات بصيغ image/* أو application/pdf أو text/* حتى 10MB.
- حماية أساسية عبر Helmet و CORS و Rate Limiting والتحقق عبر Zod.

### التقنيات

Backend:

- express
- socket.io
- mongoose
- jsonwebtoken
- bcryptjs
- multer
- zod
- helmet
- express-rate-limit
- cors

Frontend:

- react
- vite
- socket.io-client
- react-icons

### هيكل المشروع

```text
ChatApp/
├─ Backend/
│  ├─ index.js
│  ├─ app.js
│  ├─ server.js
│  ├─ controllers/
│  ├─ middlewares/
│  ├─ models/
│  ├─ routes/
│  ├─ socket/
│  ├─ utils/
│  └─ uploads/
└─ Frontend/
   └─ client/
      ├─ src/components/
      ├─ src/hooks/
      ├─ src/pages/
      └─ ...
```

### المتطلبات

- Node.js 18+
- npm
- MongoDB (محلي أو Atlas)

### إعداد البيئة

أنشئ ملف .env داخل Backend:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/chatapp
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=change_this_secret
UPLOAD_DIR=uploads
```

ملاحظات:

- MONGODB_URI مطلوب لتشغيل السيرفر.
- إذا لم يتم ضبط JWT_SECRET فهناك قيمة افتراضية للتطوير فقط.
- الواجهة حاليا تستخدم عنوان API ثابتا داخل الكود: http://localhost:5000.

### التشغيل المحلي

1) تشغيل Backend

```bash
cd Backend
npm install
npm start
```

2) تشغيل Frontend

```bash
cd Frontend/client
npm install
npm run dev
```

العناوين الافتراضية:

- Backend: http://localhost:5000
- Frontend: http://localhost:5173

### REST API

Auth:

- POST /api/auth/register
- POST /api/auth/login

Users:

- GET /api/users/me
- GET /api/users/users

Rooms:

- GET /api/rooms
- GET /api/rooms/private/:otherUserId
- GET /api/rooms/:roomId/messages?limit=20&before=<ISO_DATE>

Uploads:

- POST /api/uploads
  - نوع الطلب: multipart/form-data
  - اسم الحقل: file

### Socket.IO Events

Client -> Server:

- joinRoom { roomId }
- typing { roomId, isTyping }
- sendMessage { roomId, type, text?, mediaUrl?, mediaName?, clientMessageId? }
- markDelivered { roomId, messageId }
- markRead { roomId, messageId? }

Server -> Client:

- presenceUpdate
- typing
- messageAccepted
- receiveMessage
- messageStatusUpdated
- messageError

### الأمان والحدود

- JWT لحماية REST API والـ Socket.
- bcrypt لتشفير كلمات المرور.
- Helmet لهيدرات الأمان.
- Rate limit عام على API: 500 طلب لكل 15 دقيقة.
- Rate limit مخصص لمسارات المصادقة: 30 طلب لكل 15 دقيقة.
- Rate limit داخلي في Socket لإرسال الرسائل والـ typing.
- تقييد أنواع الملفات المرفوعة وحجمها حتى 10MB.

### أوامر مهمة

Backend:

- npm start

Frontend:

- npm run dev
- npm run build
- npm run preview
- npm run lint

### ملاحظات تطوير

- Backend/server.js موجود للتوافق ويعيد التوجيه إلى Backend/index.js.
- الغرف العامة يتم Seed لها تلقائيا إذا لم تكن موجودة.
- delivered/read مطبقة فعليا على المحادثات الخاصة.

### تحسينات مستقبلية مقترحة

- استخدام VITE_* في الواجهة لتحديد API و Socket URLs من البيئة.
- إضافة اختبارات unit و integration.
- تحسين رسائل الأخطاء للمستخدم النهائي.
- إضافة بحث داخل الرسائل وإشعارات متقدمة.