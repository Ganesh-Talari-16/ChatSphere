import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    if (env.SMTP_USER && env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    } else {
      logger.info('📧 Mailer: No SMTP credentials provided. Running in LOG mode.');
    }
  }

  async sendEmail(to: string, subject: string, html: string, text: string) {
    if (this.transporter) {
      try {
        await this.transporter.sendMail({
          from: env.FROM_EMAIL,
          to,
          subject,
          html,
          text,
        });
        logger.info(`📧 Email sent successfully to ${to} (Subject: ${subject})`);
      } catch (error) {
        logger.error(`❌ Failed to send email to ${to}:`, error);
      }
    } else {
      logger.info(`
============================================================
[MOCK EMAIL SENT]
To: ${to}
From: ${env.FROM_EMAIL}
Subject: ${subject}
Text Body:
${text}
============================================================
      `);
    }
  }

  async sendVerificationCode(to: string, code: string) {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">Welcome to ChatSphere!</h2>
        <p>Thank you for signing up. Please verify your email address using the code below:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 4px; padding: 10px 20px; background-color: #f3f4f6; border-radius: 6px; color: #1e1b4b;">
            ${code}
          </span>
        </div>
        <p>This code will expire in 24 hours. If you did not request this, you can safely ignore this email.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #64748b; text-align: center;">&copy; ChatSphere Infrastructure. All rights reserved.</p>
      </div>
    `;
    const text = `Welcome to ChatSphere! Your email verification code is: ${code}. Please enter it to complete registration.`;
    await this.sendEmail(to, 'Verify your email - ChatSphere', html, text);
  }

  async sendPasswordResetLink(to: string, token: string) {
    const resetUrl = `http://localhost/reset-password?token=${token}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">Reset your Password</h2>
        <p>You requested to reset your password. Click the link below to set a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
            Reset Password
          </a>
        </div>
        <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
        <p style="font-size: 13px; color: #4f46e5; word-break: break-all;">${resetUrl}</p>
        <p>This link will expire in 1 hour. If you did not request a password reset, please ignore this email.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #64748b; text-align: center;">&copy; ChatSphere Infrastructure. All rights reserved.</p>
      </div>
    `;
    const text = `Reset your password by visiting this link: ${resetUrl}. This link will expire in 1 hour.`;
    await this.sendEmail(to, 'Reset your password - ChatSphere', html, text);
  }
}

export const emailService = new EmailService();
