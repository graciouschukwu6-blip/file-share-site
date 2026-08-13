require('dotenv').config();
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Config file for passwords (so admin can change visitor password)
const CONFIG_PATH = path.join(__dirname, 'config.json');

function getConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    const defaults = { visitorPassword: 'visitor123', adminPassword: 'admin456' };
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(defaults, null, 2));
    return defaults;
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 } // 24 hours
}));

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB max
});

// Auth middleware for visitors
function requireVisitorAuth(req, res, next) {
  if (req.session.visitorAuthenticated) return next();
  res.redirect('/');
}

// Auth middleware for admin
function requireAdminAuth(req, res, next) {
  if (req.session.adminAuthenticated) return next();
  res.redirect('/admin/login');
}

// File icon helper
function getFileIcon(filename) {
  const ext = path.extname(filename).toLowerCase();
  const icons = {
    '.pdf': '\ud83d\udcd5',
    '.doc': '\ud83d\udcd8', '.docx': '\ud83d\udcd8',
    '.xls': '\ud83d\udcd7', '.xlsx': '\ud83d\udcd7',
    '.ppt': '\ud83d\udcd9', '.pptx': '\ud83d\udcd9',
    '.zip': '\ud83d\udddc\ufe0f', '.rar': '\ud83d\udddc\ufe0f', '.7z': '\ud83d\udddc\ufe0f',
    '.jpg': '\ud83d\uddbc\ufe0f', '.jpeg': '\ud83d\uddbc\ufe0f', '.png': '\ud83d\uddbc\ufe0f',
    '.gif': '\ud83d\uddbc\ufe0f', '.svg': '\ud83d\uddbc\ufe0f',
    '.mp4': '\ud83c\udfac', '.avi': '\ud83c\udfac', '.mov': '\ud83c\udfac', '.mkv': '\ud83c\udfac',
    '.mp3': '\ud83c\udfb5', '.wav': '\ud83c\udfb5', '.flac': '\ud83c\udfb5',
    '.txt': '\ud83d\udcc4', '.csv': '\ud83d\udcc4',
    '.exe': '\u2699\ufe0f', '.msi': '\u2699\ufe0f',
  };
  return icons[ext] || '\ud83d\udcc4';
}

// Make getFileIcon available in all EJS templates
app.locals.getFileIcon = getFileIcon;

// Helper: get list of uploaded files
function getUploadedFiles() {
  const uploadDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadDir)) return [];

  return fs.readdirSync(uploadDir)
    .filter(file => file !== '.gitkeep')
    .map(filename => {
      const filePath = path.join(uploadDir, filename);
      const stats = fs.statSync(filePath);
      const displayName = filename.replace(/^\d+-/, '');
      return {
        filename,
        displayName,
        size: formatFileSize(stats.size),
        uploadDate: stats.mtime.toLocaleDateString('en-US', {
          year: 'numeric', month: 'short', day: 'numeric'
        })
      };
    })
    .sort((a, b) => b.filename.localeCompare(a.filename));
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// ==================== VISITOR ROUTES ====================

// Landing page (password gate)
app.get('/', (req, res) => {
  if (req.session.visitorAuthenticated) return res.redirect('/home');
  res.render('landing', { error: null });
});

// Visitor login
app.post('/login', (req, res) => {
  const { password } = req.body;
  const config = getConfig();
  if (password && password === config.visitorPassword) {
    req.session.visitorAuthenticated = true;
    res.redirect('/home');
  } else {
    res.render('landing', { error: 'Incorrect password. Try again.' });
  }
});

// Home page (file listing for visitors)
app.get('/home', requireVisitorAuth, (req, res) => {
  const files = getUploadedFiles();
  res.render('home', { files });
});

// File download
app.get('/download/:filename', requireVisitorAuth, (req, res) => {
  const filePath = path.join(__dirname, 'uploads', req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).send('File not found');
  const displayName = req.params.filename.replace(/^\d+-/, '');
  res.download(filePath, displayName);
});

// Visitor logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// ==================== ADMIN ROUTES ====================

// Admin login page
app.get('/admin/login', (req, res) => {
  if (req.session.adminAuthenticated) return res.redirect('/admin');
  res.render('admin-login', { error: null });
});

// Admin login submit
app.post('/admin/login', (req, res) => {
  const { password } = req.body;
  const config = getConfig();
  if (password && password === config.adminPassword) {
    req.session.adminAuthenticated = true;
    res.redirect('/admin');
  } else {
    res.render('admin-login', { error: 'Incorrect admin password.' });
  }
});

// Admin dashboard
app.get('/admin', requireAdminAuth, (req, res) => {
  const files = getUploadedFiles();
  const config = getConfig();
  res.render('admin', { files, success: null, config });
});

// Admin file upload
app.post('/admin/upload', requireAdminAuth, upload.array('files', 10), (req, res) => {
  const files = getUploadedFiles();
  const config = getConfig();
  const count = req.files ? req.files.length : 0;
  res.render('admin', { files, success: count + ' file(s) uploaded successfully!', config });
});

// Admin: change visitor password
app.post('/admin/change-visitor-password', requireAdminAuth, (req, res) => {
  const { newVisitorPassword } = req.body;
  const config = getConfig();
  if (!newVisitorPassword || newVisitorPassword.trim().length < 1) {
    const files = getUploadedFiles();
    res.render('admin', { files, success: null, error: 'Password cannot be empty.', config });
    return;
  }
  config.visitorPassword = newVisitorPassword.trim();
  saveConfig(config);
  const files = getUploadedFiles();
  res.render('admin', { files, success: 'Visitor password updated successfully!', config });
});


// Admin: change admin password
app.post('/admin/change-admin-password', requireAdminAuth, (req, res) => {
  const { currentAdminPassword, newAdminPassword } = req.body;
  const config = getConfig();
  if (!currentAdminPassword || currentAdminPassword === '' || currentAdminPassword === undefined) {
    const files = getUploadedFiles();
    res.render('admin', { files, success: null, error: 'Please enter your current password.', config });
    return;
  }
  if (currentAdminPassword !== config.adminPassword) {
    const files = getUploadedFiles();
    res.render('admin', { files, success: null, error: 'Current admin password is incorrect.', config });
    return;
  }
  if (!newAdminPassword || newAdminPassword.trim().length < 1) {
    const files = getUploadedFiles();
    res.render('admin', { files, success: null, error: 'New password cannot be empty.', config });
    return;
  }
  config.adminPassword = newAdminPassword.trim();
  saveConfig(config);
  const files = getUploadedFiles();
  res.render('admin', { files, success: 'Admin password updated successfully!', config });
});

// Admin file delete
app.post('/admin/delete/:filename', requireAdminAuth, (req, res) => {
  const filePath = path.join(__dirname, 'uploads', req.params.filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  res.redirect('/admin');
});

// Admin logout
app.get('/admin/logout', (req, res) => {
  req.session.adminAuthenticated = false;
  res.redirect('/admin/login');
});

// ==================== START SERVER ====================
app.listen(PORT, () => {
  console.log('Server running on http://localhost:' + PORT);
});
