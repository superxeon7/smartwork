const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // use STARTTLS
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

/**
 * Send a password reset email with a clickable link
 */
async function sendResetEmail(toEmail, userName, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

    const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #0d1117; color: #e6edf3; padding: 32px; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="background: linear-gradient(135deg, #6c63ff, #00d2ff); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-size: 28px; margin: 0;">⚡ SmartWork</h1>
      </div>
      <h2 style="color: #e6edf3; font-size: 20px;">Password Reset Request</h2>
      <p style="color: #8b949e; line-height: 1.6;">Hi <strong style="color: #e6edf3;">${userName}</strong>,</p>
      <p style="color: #8b949e; line-height: 1.6;">We received a request to reset your password. Click the button below to set a new password:</p>
      <div style="text-align: center; margin: 28px 0;">
        <a href="${resetUrl}" style="background: linear-gradient(135deg, #6c63ff, #00d2ff); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 16px; display: inline-block;">
          Reset Password
        </a>
      </div>
      <p style="color: #8b949e; font-size: 13px; line-height: 1.6;">This link will expire in <strong>1 hour</strong>. If you didn't request this, you can safely ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #21262d; margin: 24px 0;" />
      <p style="color: #484f58; font-size: 11px; text-align: center;">SmartWork — Smart Workforce Attendance & Project Management</p>
    </div>
  `;

    await transporter.sendMail({
        from: process.env.SMTP_FROM || 'SmartWork <noreply@smartwork.com>',
        to: toEmail,
        subject: '🔑 Password Reset — SmartWork',
        html
    });
}

/**
 * Send a welcome email when admin creates a new user
 */
async function sendWelcomeEmail(toEmail, userName, tempPassword) {
    const loginUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/login`;

    const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #0d1117; color: #e6edf3; padding: 32px; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="background: linear-gradient(135deg, #6c63ff, #00d2ff); -webkit-background-clip: text; -webkit-text-fill-color: transparent; font-size: 28px; margin: 0;">⚡ SmartWork</h1>
      </div>
      <h2 style="color: #e6edf3; font-size: 20px;">Welcome to SmartWork! 🎉</h2>
      <p style="color: #8b949e; line-height: 1.6;">Hi <strong style="color: #e6edf3;">${userName}</strong>,</p>
      <p style="color: #8b949e; line-height: 1.6;">Your account has been created by an administrator. Here are your login credentials:</p>
      <div style="background: #161b22; border: 1px solid #21262d; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <p style="margin: 4px 0; color: #8b949e;">Email: <strong style="color: #e6edf3;">${toEmail}</strong></p>
        <p style="margin: 4px 0; color: #8b949e;">Temporary Password: <strong style="color: #f0883e;">${tempPassword}</strong></p>
      </div>
      <p style="color: #f85149; font-size: 13px; line-height: 1.6;">⚠️ Please login and change your password immediately.</p>
      <div style="text-align: center; margin: 28px 0;">
        <a href="${loginUrl}" style="background: linear-gradient(135deg, #6c63ff, #00d2ff); color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 16px; display: inline-block;">
          Login Now
        </a>
      </div>
      <hr style="border: none; border-top: 1px solid #21262d; margin: 24px 0;" />
      <p style="color: #484f58; font-size: 11px; text-align: center;">SmartWork — Smart Workforce Attendance & Project Management</p>
    </div>
  `;

    await transporter.sendMail({
        from: process.env.SMTP_FROM || 'SmartWork <noreply@smartwork.com>',
        to: toEmail,
        subject: '🎉 Welcome to SmartWork — Your Account Details',
        html
    });
}

module.exports = { sendResetEmail, sendWelcomeEmail, transporter };
