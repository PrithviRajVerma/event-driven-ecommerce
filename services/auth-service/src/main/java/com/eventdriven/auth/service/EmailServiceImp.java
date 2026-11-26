package com.eventdriven.auth.service;

import com.eventdriven.auth.config.ResendProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class EmailServiceImp implements EmailService {

    private final ResendProperties resendProperties;
    private final RestClient restClient;
    private final JavaMailSender mailSender;
    private final String smtpHost;
    private final String smtpFrom;
    private final String frontendUrl;

    public EmailServiceImp(
            ResendProperties resendProperties,
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String smtpHost,
            @Value("${SMTP_FROM:${spring.mail.username:}}") String smtpFrom,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl
    ) {
        this.resendProperties = resendProperties;
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.smtpHost = smtpHost;
        this.smtpFrom = smtpFrom;
        this.frontendUrl = frontendUrl.endsWith("/")
                ? frontendUrl.substring(0, frontendUrl.length() - 1)
                : frontendUrl;

        String apiUrl = StringUtils.hasText(resendProperties.getApiUrl())
                ? resendProperties.getApiUrl()
                : "https://api.resend.com/emails";

        this.restClient = RestClient.builder()
                .baseUrl(apiUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Override
    public void sendVerificationEmail(String email, String token) {
        String verificationLink = frontendUrl + "/verify-email?token=" + token;
        String subject = "Verify your Kinetic Goods account";
        String textBody = "Welcome to Kinetic Goods!\n\n"
                + "Please verify your email address by opening the link below:\n"
                + verificationLink + "\n\n"
                + "If you did not create an account, you can safely ignore this email.";

        dispatchEmail(email, subject, textBody, verificationLink);
    }

    @Override
    public void sendPasswordResetEmail(String email, String token) {
        String resetLink = frontendUrl + "/reset-password?token=" + token;
        String subject = "Reset your Kinetic Goods password";
        String textBody = "We received a request to reset your Kinetic Goods password.\n\n"
                + "Click the link below to choose a new password (valid for 5 minutes):\n"
                + resetLink + "\n\n"
                + "If you did not request a password reset, you can safely ignore this email.";

        dispatchEmail(email, subject, textBody, resetLink);
    }

    private void dispatchEmail(String to, String subject, String textBody, String actionLink) {
        boolean smtpConfigured = StringUtils.hasText(smtpHost) && mailSender != null;
        boolean resendConfigured = StringUtils.hasText(resendProperties.getApiKey());

        if (smtpConfigured) {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                if (StringUtils.hasText(smtpFrom)) {
                    message.setFrom(smtpFrom);
                }
                message.setTo(to);
                message.setSubject(subject);
                message.setText(textBody);

                mailSender.send(message);
                log.info("Auth email sent via SMTP to {} with subject '{}'", to, subject);
                return;
            } catch (Exception ex) {
                if (resendConfigured) {
                    log.warn("SMTP failed for {} ({}). Falling back to Resend API...", to, ex.getMessage());
                } else {
                    log.error("SMTP failed for {}: {}", to, ex.getMessage(), ex);
                    throw new RuntimeException("SMTP dispatch failure: " + ex.getMessage(), ex);
                }
            }
        }

        if (resendConfigured) {
            sendViaResend(to, subject, textBody);
            return;
        }

        log.info("[Mock Email - SMTP & RESEND_API_KEY not set] To: {}, Subject: '{}', Link: {}",
                to, subject, actionLink);
    }

    private void sendViaResend(String to, String subject, String textBody) {
        String recipient = StringUtils.hasText(resendProperties.getDefaultRecipient())
                ? resendProperties.getDefaultRecipient()
                : to;

        String from = StringUtils.hasText(resendProperties.getFromEmail())
                ? resendProperties.getFromEmail()
                : "onboarding@resend.dev";

        Map<String, Object> payload = Map.of(
                "from", from,
                "to", List.of(recipient),
                "subject", subject,
                "text", textBody
        );

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.post()
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + resendProperties.getApiKey())
                    .body(payload)
                    .retrieve()
                    .body(Map.class);

            log.info("Auth email sent via Resend API to {} (target: {}). Resend ID: {}",
                    recipient, to, response != null ? response.get("id") : "unknown");
        } catch (RestClientResponseException ex) {
            log.error("Resend API error sending auth email to {}: status={}, body={}",
                    recipient, ex.getStatusCode(), ex.getResponseBodyAsString(), ex);
            throw new RuntimeException("Resend API error: " + ex.getResponseBodyAsString(), ex);
        } catch (Exception ex) {
            log.error("Unexpected error sending auth email via Resend to {}: {}",
                    recipient, ex.getMessage(), ex);
            throw new RuntimeException("Resend dispatch failure: " + ex.getMessage(), ex);
        }
    }
}
