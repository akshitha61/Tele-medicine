# 🏥 MediConnect — Advanced Telemedicine System

A full-stack, production-ready telemedicine platform with **Video Consultation**, **Online Pharmacy**, and **Blood Bank Management**.

---

## 🚀 Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Frontend   | React.js 18, React Router v6, Axios |
| Backend    | Node.js, Express.js                 |
| Database   | MongoDB with Mongoose               |
| Auth       | JWT (JSON Web Tokens) + bcryptjs    |
| Video      | WebRTC (getUserMedia + RTCPeerConnection) |
| Styling    | Custom CSS (no UI library)          |

---

## 📁 Project Structure

```
telemedicine/
├── backend/
│   ├── config/
│   │   └── seed.js              # Database seeder with sample data
│   ├── middleware/
│   │   └── auth.js              # JWT auth + role-based authorization
│   ├── models/
│   │   ├── User.js              # User schema (patient/doctor/admin)
│   │   ├── Appointment.js       # Appointment schema
│   │   └── index.js             # Prescription, Medicine, Order, BloodBank schemas
│   ├── routes/
│   │   ├── auth.js              # Register, Login, Profile
│   │   ├── appointments.js      # Book, manage appointments + chat
│   │   ├── prescriptions.js     # E-prescriptions CRUD
│   │   ├── pharmacy.js          # Medicines + Orders
│   │   ├── bloodbank.js         # Blood stock + requests
│   │   ├── users.js             # Admin user management
│   │   └── video.js             # Video room info
│   ├── .env                     # Environment variables
│   ├── package.json
│   └── server.js                # Express app entry point
│
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── components/
        │   └── shared/
        │       ├── Sidebar.js           # Role-based navigation sidebar
        │       └── DashboardLayout.js   # Layout wrapper
        ├── context/
        │   ├── AuthContext.js           # Global auth state
        │   └── CartContext.js           # Shopping cart state
        ├── pages/
        │   ├── LoginPage.js             # Login with quick demo buttons
        │   ├── RegisterPage.js          # Patient/Doctor registration
        │   ├── PatientDashboard.js      # Patient home dashboard
        │   ├── DoctorDashboard.js       # Doctor home dashboard
        │   ├── AdminDashboard.js        # Admin full management panel
        │   ├── AppointmentsPage.js      # View/manage appointments + chat
        │   ├── BookAppointmentPage.js   # Find doctor & book
        │   ├── PrescriptionsPage.js     # View e-prescriptions
        │   ├── PharmacyPage.js          # Browse medicines, cart, orders
        │   ├── BloodBankPage.js         # Blood availability + requests
        │   ├── VideoConsultPage.js      # WebRTC video consultation
        │   └── NotFoundPage.js          # 404 page
        ├── utils/
        │   └── api.js                   # Centralized Axios API client
        ├── App.js                       # Router + protected routes
        ├── index.js                     # React entry point
        └── index.css                    # Global styles
```

---

## ⚙️ Setup Instructions

### Prerequisites
- Node.js v16+
- MongoDB (local) or MongoDB Atlas URI
- npm or yarn

---

### Step 1: Clone and Setup

```bash
# Navigate to the project
cd telemedicine
```

---

### Step 2: Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment variables
# Edit .env file — update MONGODB_URI if needed:
# MONGODB_URI=mongodb://localhost:27017/telemedicine
# JWT_SECRET=your_secret_here

# Seed the database with sample data
npm run seed

# Start the backend server
npm run dev     # development (nodemon)
# or
npm start       # production
```

Backend runs on: **http://localhost:5000**

---

### Step 3: Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Start the React app
npm start
```

Frontend runs on: **http://localhost:3000**

---

## 🔐 Test Credentials

| Role    | Email                              | Password   |
|---------|------------------------------------|------------|
| Admin   | admin@telemedicine.com             | admin123   |
| Doctor  | sarah.johnson@telemedicine.com     | doctor123  |
| Doctor  | rajesh.kumar@telemedicine.com      | doctor123  |
| Doctor  | priya.sharma@telemedicine.com      | doctor123  |
| Patient | john.smith@example.com             | patient123 |
| Patient | priya.reddy@example.com            | patient123 |

> **Quick Login**: The login page has "Quick Demo Login" buttons to auto-fill credentials.

---

## 🗄️ Database Schema

### Users Collection
```json
{
  "name": "String (required)",
  "email": "String (unique, required)",
  "password": "String (bcrypt hashed)",
  "role": "patient | doctor | admin",
  "phone": "String",
  "specialization": "String (doctor only)",
  "experience": "Number (doctor only)",
  "licenseNumber": "String (doctor only)",
  "consultationFee": "Number (doctor only)",
  "availability": "[{ day, startTime, endTime }]",
  "dateOfBirth": "Date (patient only)",
  "bloodGroup": "A+ | A- | B+ | B- | AB+ | AB- | O+ | O-",
  "address": "String (patient only)",
  "medicalHistory": "[String]",
  "isActive": "Boolean"
}
```

### Appointments Collection
```json
{
  "patient": "ObjectId → User",
  "doctor": "ObjectId → User",
  "date": "Date",
  "timeSlot": "String",
  "type": "video | chat",
  "status": "pending | confirmed | ongoing | completed | cancelled",
  "symptoms": "String",
  "roomId": "String (UUID for video room)",
  "chatMessages": "[{ sender, senderName, message, timestamp }]",
  "fee": "Number",
  "paymentStatus": "pending | paid"
}
```

### Prescriptions Collection
```json
{
  "appointment": "ObjectId → Appointment",
  "patient": "ObjectId → User",
  "doctor": "ObjectId → User",
  "diagnosis": "String",
  "medicines": "[{ name, dosage, frequency, duration, instructions }]",
  "advice": "String",
  "followUpDate": "Date"
}
```

### Medicines Collection
```json
{
  "name": "String",
  "genericName": "String",
  "category": "tablet | capsule | syrup | injection | cream | drops | inhaler",
  "manufacturer": "String",
  "price": "Number",
  "stock": "Number",
  "unit": "String",
  "description": "String",
  "requiresPrescription": "Boolean",
  "expiryDate": "Date",
  "isActive": "Boolean"
}
```

### Orders Collection
```json
{
  "patient": "ObjectId → User",
  "prescription": "ObjectId → Prescription (optional)",
  "items": "[{ medicine, medicineName, quantity, price, subtotal }]",
  "totalAmount": "Number",
  "status": "pending | confirmed | processing | shipped | delivered | cancelled",
  "deliveryAddress": "String",
  "paymentMethod": "cash_on_delivery | online"
}
```

### BloodBank Collection
```json
{
  "bloodGroup": "A+ | A- | B+ | B- | AB+ | AB- | O+ | O-",
  "availableUnits": "Number",
  "lastUpdated": "Date",
  "requests": "[{ patient, patientName, unitsRequired, urgency, status, hospital, notes }]"
}
```

---

## 🔌 API Reference

### Auth Routes (`/api/auth`)
| Method | Endpoint          | Access | Description             |
|--------|-------------------|--------|-------------------------|
| POST   | `/register`       | Public | Register patient/doctor |
| POST   | `/login`          | Public | Login all roles         |
| GET    | `/me`             | Auth   | Get current user        |
| PUT    | `/profile`        | Auth   | Update profile          |

### Appointments (`/api/appointments`)
| Method | Endpoint             | Access         | Description              |
|--------|----------------------|----------------|--------------------------|
| GET    | `/doctors`           | Auth           | List all doctors         |
| POST   | `/`                  | Patient        | Book appointment         |
| GET    | `/my`                | Auth           | My appointments          |
| GET    | `/`                  | Admin          | All appointments         |
| GET    | `/:id`               | Auth           | Single appointment       |
| PUT    | `/:id/status`        | Auth           | Update status            |
| POST   | `/:id/chat`          | Auth           | Send chat message        |

### Prescriptions (`/api/prescriptions`)
| Method | Endpoint              | Access         | Description            |
|--------|-----------------------|----------------|------------------------|
| POST   | `/`                   | Doctor         | Create prescription    |
| GET    | `/my`                 | Auth           | My prescriptions       |
| GET    | `/:id`                | Auth           | Single prescription    |
| GET    | `/patient/:patientId` | Doctor, Admin  | Patient history        |

### Pharmacy (`/api/pharmacy`)
| Method | Endpoint                    | Access  | Description         |
|--------|-----------------------------|---------|---------------------|
| GET    | `/medicines`                | Public  | List medicines      |
| POST   | `/medicines`                | Admin   | Add medicine        |
| PUT    | `/medicines/:id`            | Admin   | Update medicine     |
| PATCH  | `/medicines/:id/stock`      | Admin   | Update stock        |
| DELETE | `/medicines/:id`            | Admin   | Remove medicine     |
| POST   | `/orders`                   | Patient | Place order         |
| GET    | `/orders/my`                | Patient | My orders           |
| GET    | `/orders`                   | Admin   | All orders          |
| PUT    | `/orders/:id/status`        | Admin   | Update order status |

### Blood Bank (`/api/bloodbank`)
| Method | Endpoint                          | Access  | Description          |
|--------|-----------------------------------|---------|----------------------|
| GET    | `/`                               | Public  | All blood groups     |
| POST   | `/request`                        | Patient | Request blood        |
| GET    | `/admin/requests`                 | Admin   | All requests         |
| PUT    | `/:bloodGroup/stock`              | Admin   | Update stock         |
| PATCH  | `/:bloodGroup/requests/:id`       | Admin   | Update request status|

---

## 🧩 Features Summary

### 🧑 Patient
- Register/Login with personal + medical info
- Book appointments with any doctor (choose time slot)
- Join video/chat consultations
- View and expand e-prescriptions from doctors
- Order medicines from pharmacy with cart
- Check blood bank availability + request blood
- Personal dashboard with stats

### 👨‍⚕️ Doctor
- Register/Login with professional info (specialization, license)
- View and manage appointment requests (confirm/cancel)
- Join video consultations with patients
- Write detailed e-prescriptions (medicines, dosage, advice)
- Mark appointments as completed
- View patient history

### 👑 Admin
- Predefined admin account (admin@telemedicine.com)
- Manage all users (activate/deactivate)
- View all appointments system-wide
- Add/edit/delete medicines and manage stock
- Manage and fulfill blood requests
- Update blood bank inventory per blood group
- Dashboard with system-wide statistics

---

## 📹 Video Consultation

The video consultation uses **WebRTC** with:
- `getUserMedia` API for camera/microphone access
- `RTCPeerConnection` with Google STUN servers
- Local and remote video streams (picture-in-picture layout)
- Mute/unmute audio and video controls
- Call duration timer
- **Fallback chat** for poor connectivity (persisted in DB)
- Unique room ID per appointment (UUID)

> **Note**: For production, add a **signaling server** (Socket.io) and **TURN server** for NAT traversal.

---

## 🔒 Security Features

- ✅ JWT authentication with 7-day expiry
- ✅ Password hashing with bcrypt (12 rounds)
- ✅ Role-based route protection (patient/doctor/admin)
- ✅ Input validation with express-validator
- ✅ Password field excluded from all API responses (select: false)
- ✅ CORS configured for frontend origin only
- ✅ Participant-only access to video rooms
- ✅ Stock validation before order placement

---

## 🌱 Sample Data Included

After running `npm run seed`:
- **1 Admin** account
- **5 Doctors** (Cardiologist, General Physician, Dermatologist, Orthopedic, Pediatrician)
- **3 Patients** with blood groups and medical history
- **12 Medicines** across all categories with realistic stock
- **8 Blood Groups** with varying unit availability

---

## 🛠️ Production Deployment Notes

1. **Signaling Server**: Add Socket.io for WebRTC peer negotiation
2. **TURN Server**: Use Coturn or Twilio TURN for NAT traversal
3. **File Storage**: Add Cloudinary/S3 for prescription PDFs
4. **Payment**: Integrate Razorpay for online payments
5. **Notifications**: Add email (Nodemailer) or SMS (Twilio) alerts
6. **Rate Limiting**: Add express-rate-limit middleware
7. **HTTPS**: Required for WebRTC camera access in production
8. **Environment**: Set NODE_ENV=production and use strong JWT_SECRET

---

## 📄 License

MIT License — Free to use, modify, and distribute.
