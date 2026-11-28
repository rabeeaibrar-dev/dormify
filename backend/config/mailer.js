const nodemailer = require('nodemailer');
require('dotenv').config(); // Load environment variables from .env file

// Create a transporter object using Gmail service
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // Gmail address from .env
    pass: process.env.EMAIL_PASS, // Gmail App Password from .env
  },
});

// Verify transporter configuration on server start
transporter.verify((error, success) => {
  if (error) {
    console.log("Mailer Error:", error.message); // Log error if config is wrong
  } else {
    console.log("Mailer is ready to send emails"); // Log success if config is correct
  }
});

module.exports = transporter; // Export transporter for use in other files