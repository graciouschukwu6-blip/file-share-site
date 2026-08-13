# File Share Site

A password-protected file sharing site where you (admin) upload files and visitors can download them.

## Features

- **Landing page** — visitors must enter a shared password to access
- **Home page** — lists all uploaded files with download buttons
- **Admin dashboard** — separate password-protected page for uploading and managing files
- Drag & drop file upload
- File type icons
- Responsive design (mobile-friendly)
- Dark theme UI

## Setup

### 1. Install dependencies

```bash
cd file-share-site
npm install

```

### 2. Configure passwords

Edit the `.env` file and set your passwords:

```env
VISITOR_PASSWORD=your-visitor-password
ADMIN_PASSWORD=your-admin-password
SESSION_SECRET=some-random-string-here
PORT=3000

```

### 3. Run the server

```bash
npm start

```

Or with auto-reload during development:

```bash
npm run dev

```

### 4. Access the site

- **Visitor page:** `http://localhost:3000`
- **Admin page:** `http://localhost:3000/admin/login`

## Deployment

To deploy online (so others can access it), you can use:

- **Render** (free tier) — push to GitHub, connect repo
- **Railway** — similar to Render
- **Vercel** — works but better suited for serverless
- **VPS** (DigitalOcean, Linode) — most control

### Important for deployment:

- Set environment variables in your hosting platform's dashboard
- Make sure the `uploads/` directory is persistent (some platforms reset files on deploy)
- For permanent file storage, consider adding cloud storage (AWS S3, Cloudinary)

## File Structure

```
file-share-site/
├── server.js          # Main server
├── package.json       # Dependencies
├── .env               # Passwords & config
├── .gitignore
├── uploads/           # Uploaded files stored here
├── public/
│   └── css/
│       └── style.css  # Styling
└── views/
    ├── landing.ejs    # Password gate page
    ├── home.ejs       # File listing for visitors
    ├── admin-login.ejs # Admin login page
    └── admin.ejs      # Admin dashboard

```

