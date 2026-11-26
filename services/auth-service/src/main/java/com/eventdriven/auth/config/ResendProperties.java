package com.eventdriven.auth.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "resend")
public class ResendProperties {

    private String apiKey;
    private String fromEmail = "onboarding@resend.dev";
    private String defaultRecipient;
    private String apiUrl = "https://api.resend.com/emails";
}
