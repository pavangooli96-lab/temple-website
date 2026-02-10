const express = require('express');
const session = require('express-session');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Import database (initializes on load)
require('./database');

// Import middleware
const { requireAuth } = require('./middleware/auth');

// Import controllers
const authController = require('./controllers/authController');
const poojaController = require('./controllers/poojaController');
const eventController = require('./controllers/eventController');
const galleryController = require('./controllers/galleryController');
const donationController = require('./controllers/donationController');
const announcementController = require('./controllers/announcementController');
const contactController = require('./controllers/contactController');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'kariyamma-temple-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        httpOnly: true
    }
}));

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/admin', express.static(path.join(__dirname, '..', 'admin')));

// Create upload directories if they don't exist
const uploadDirs = [
    'uploads/gallery/images',
    'uploads/gallery/videos',
    'uploads/events',
    'uploads/qr-codes'
];

uploadDirs.forEach(dir => {
    const fullPath = path.join(__dirname, dir);
    if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
    }
});

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        let uploadPath = 'uploads/gallery/';

        if (file.mimetype.startsWith('image/')) {
            uploadPath += 'images/';
        } else if (file.mimetype.startsWith('video/')) {
            uploadPath += 'videos/';
        }

        cb(null, path.join(__dirname, uploadPath));
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    },
    fileFilter: function (req, file, cb) {
        const allowedTypes = /jpeg|jpg|png|gif|mp4|avi|mov/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only images and videos are allowed'));
        }
    }
});

// ============================================
// PUBLIC API ROUTES (No authentication required)
// ============================================

// Poojas
app.get('/api/poojas', poojaController.getAllPoojas);
app.get('/api/poojas/:id', poojaController.getPoojaById);

// Events
app.get('/api/events', eventController.getAllEvents);
app.get('/api/events/upcoming', eventController.getUpcomingEvents);
app.get('/api/events/:id', eventController.getEventById);

// Gallery
app.get('/api/gallery', galleryController.getAllGallery);
app.get('/api/gallery/:id', galleryController.getGalleryById);

// Announcements
app.get('/api/announcements', announcementController.getAllAnnouncements);
app.get('/api/announcements/recent', announcementController.getRecentAnnouncements);

// Donations (public can submit)
app.post('/api/donations', donationController.createDonation);
app.get('/api/donations/stats', donationController.getDonationStats);

// Contact form
app.post('/api/contact', contactController.submitContact);

// ============================================
// AUTHENTICATION ROUTES
// ============================================

app.post('/api/admin/login', authController.login);
app.get('/api/admin/check-auth', authController.checkAuth);
app.post('/api/admin/logout', authController.logout);

// ============================================
// ADMIN API ROUTES (Authentication required)
// ============================================

// Poojas management
app.post('/api/admin/poojas', requireAuth, poojaController.createPooja);
app.put('/api/admin/poojas/:id', requireAuth, poojaController.updatePooja);
app.delete('/api/admin/poojas/:id', requireAuth, poojaController.deletePooja);

// Events management
app.post('/api/admin/events', requireAuth, eventController.createEvent);
app.put('/api/admin/events/:id', requireAuth, eventController.updateEvent);
app.delete('/api/admin/events/:id', requireAuth, eventController.deleteEvent);

// Gallery management
app.post('/api/admin/gallery', requireAuth, upload.single('file'), galleryController.uploadGallery);
app.put('/api/admin/gallery/:id', requireAuth, galleryController.updateGallery);
app.delete('/api/admin/gallery/:id', requireAuth, galleryController.deleteGallery);

// Donations management
app.get('/api/admin/donations', requireAuth, donationController.getAllDonations);
app.delete('/api/admin/donations/:id', requireAuth, donationController.deleteDonation);

// Announcements management
app.post('/api/admin/announcements', requireAuth, announcementController.createAnnouncement);
app.put('/api/admin/announcements/:id', requireAuth, announcementController.updateAnnouncement);
app.delete('/api/admin/announcements/:id', requireAuth, announcementController.deleteAnnouncement);

// Contact submissions management
app.get('/api/admin/contacts', requireAuth, contactController.getAllContacts);
app.delete('/api/admin/contacts/:id', requireAuth, contactController.deleteContact);

// ============================================
// ERROR HANDLING
// ============================================

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: err.message || 'Something went wrong!'
    });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
    console.log('');
    console.log('='.repeat(60));
    console.log('🕉️  KARIYAMMA DEVI TEMPLE WEBSITE SERVER');
    console.log('='.repeat(60));
    console.log(`✅ Server running on: http://localhost:${PORT}`);
    console.log(`📁 Public site: http://localhost:${PORT}`);
    console.log(`🔐 Admin panel: http://localhost:${PORT}/admin`);
    console.log('='.repeat(60));
    console.log('');
});
