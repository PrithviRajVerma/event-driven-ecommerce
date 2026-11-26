package com.eventdriven.notification.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.util.StringUtils;

/**
 * Primary SMTP Email Service (supports Gmail App Passwords, Brevo SMTP, Amazon SES SMTP, etc.)
 * with optional fallback to ResendEmailService if SMTP fails.
 */
@Slf4j
public class SmtpEmailService implements EmailService {

    private final JavaMailSender mailSender;
    private final String fromEmail;
    private final EmailService fallbackService;

    public SmtpEmailService(JavaMailSender mailSender, String fromEmail, EmailService fallbackService) {
        this.mailSender = mailSender;
        this.fromEmail = fromEmail;
        this.fallbackService = fallbackService;
    }

    @Override
    public void sendEmail(String to, String subject, String body) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            if (StringUtils.hasText(fromEmail)) {
                message.setFrom(fromEmail);
            }
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);

            mailSender.send(message);
            log.info("Notification email sent via SMTP to {} with subject '{}'", to, subject);
        } catch (Exception ex) {
            if (fallbackService != null) {
                log.warn("SMTP delivery failed for {} ({}). Falling back to Resend...", to, ex.getMessage());
                fallbackService.sendEmail(to, subject, body);
                return;
            }
            log.error("SMTP delivery failed for {}: {}", to, ex.getMessage(), ex);
            throw new RuntimeException("SMTP email delivery failed: " + ex.getMessage(), ex);
        }
    }
}
