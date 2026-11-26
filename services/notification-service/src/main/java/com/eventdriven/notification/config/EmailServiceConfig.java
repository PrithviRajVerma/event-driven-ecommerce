package com.eventdriven.notification.config;

import com.eventdriven.notification.service.EmailService;
import com.eventdriven.notification.service.MockEmailService;
import com.eventdriven.notification.service.ResendEmailService;
import com.eventdriven.notification.service.SmtpEmailService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.util.StringUtils;

/**
 * Dynamic configuration for EmailService:
 * 1. Uses SmtpEmailService when 'spring.mail.host' is configured (with Resend fallback if 'resend.api-key' is also set).
 * 2. Uses ResendEmailService when 'resend.api-key' is provided without SMTP.
 * 3. Gracefully falls back to MockEmailService when neither is configured (dev / tests).
 */
@Slf4j
@Configuration
public class EmailServiceConfig {

    @Bean
    @ConditionalOnExpression("T(org.springframework.util.StringUtils).hasText('${spring.mail.host:}')")
    public EmailService smtpEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            ResendProperties resendProperties,
            @Value("${SMTP_FROM:${spring.mail.username:}}") String fromEmail
    ) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            if (StringUtils.hasText(resendProperties.getApiKey())) {
                log.info("JavaMailSender unavailable; falling back to ResendEmailService.");
                return new ResendEmailService(resendProperties);
            }
            return new MockEmailService();
        }

        EmailService fallback = StringUtils.hasText(resendProperties.getApiKey())
                ? new ResendEmailService(resendProperties)
                : null;

        log.info("Configuring SmtpEmailService (from: {}, resend fallback: {})",
                fromEmail, fallback != null ? "enabled" : "disabled");
        return new SmtpEmailService(mailSender, fromEmail, fallback);
    }

    @Bean
    @ConditionalOnExpression("!T(org.springframework.util.StringUtils).hasText('${spring.mail.host:}') && T(org.springframework.util.StringUtils).hasText('${resend.api-key:}')")
    public EmailService resendEmailService(ResendProperties properties) {
        log.info("Configuring live ResendEmailService with from: {}", properties.getFromEmail());
        return new ResendEmailService(properties);
    }

    @Bean
    @ConditionalOnMissingBean(EmailService.class)
    public EmailService mockEmailService() {
        log.info("No SMTP or 'resend.api-key' detected. Initializing MockEmailService for local development and testing.");
        return new MockEmailService();
    }
}
