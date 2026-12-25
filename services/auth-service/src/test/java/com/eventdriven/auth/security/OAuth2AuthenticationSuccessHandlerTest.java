package com.eventdriven.auth.security;

import com.eventdriven.auth.entity.OAuthAccount;
import com.eventdriven.auth.entity.Role;
import com.eventdriven.auth.entity.User;
import com.eventdriven.auth.entity.UserRole;
import com.eventdriven.auth.enums.OAuthProvider;
import com.eventdriven.auth.enums.UserStatus;
import com.eventdriven.auth.repository.OAuthAccountRepository;
import com.eventdriven.auth.repository.RefreshSessionRepository;
import com.eventdriven.auth.repository.RoleRepository;
import com.eventdriven.auth.repository.UserRepository;
import com.eventdriven.auth.repository.UserRoleRepository;
import com.eventdriven.auth.service.AuthCookiesService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OAuth2AuthenticationSuccessHandlerTest {

    @Mock private UserRepository userRepository;
    @Mock private OAuthAccountRepository oAuthAccountRepository;
    @Mock private TokenService tokenService;
    @Mock private TokenHashService tokenHashService;
    @Mock private RefreshSessionRepository refreshSessionRepository;
    @Mock private UserRoleRepository userRoleRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private JwtTokenService jwtTokenService;
    @Mock private AuthCookiesService authCookiesService;

    private OAuth2AuthenticationSuccessHandler handler;

    @BeforeEach
    void setUp() {
        handler = new OAuth2AuthenticationSuccessHandler(
                userRepository,
                oAuthAccountRepository,
                tokenService,
                tokenHashService,
                refreshSessionRepository,
                userRoleRepository,
                roleRepository,
                jwtTokenService,
                authCookiesService
        );
        ReflectionTestUtils.setField(handler, "frontendUrl", "http://localhost:5173");
    }

    @Test
    void rejectsUnverifiedGoogleEmail() throws Exception {
        Authentication auth = mockOAuth("user@example.com", "sub-123", false);
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        handler.onAuthenticationSuccess(request, response, auth);

        assertEquals("http://localhost:5173/login?error=unverified_email", response.getRedirectedUrl());
        verify(userRepository, never()).save(any());
        verify(oAuthAccountRepository, never()).save(any());
        assertTrue(response.getHeaders(HttpHeaders.SET_COOKIE).isEmpty());
    }

    @Test
    void rejectsDisabledUser() throws Exception {
        Authentication auth = mockOAuth("disabled@example.com", "sub-456", true);
        User disabledUser = new User();
        disabledUser.setId(UUID.randomUUID());
        disabledUser.setEmail("disabled@example.com");
        disabledUser.setStatus(UserStatus.DISABLED);

        OAuthAccount account = new OAuthAccount();
        account.setUser(disabledUser);
        account.setProvider(OAuthProvider.GOOGLE);
        account.setProviderUserId("sub-456");

        when(oAuthAccountRepository.findByProviderAndProviderUserId(OAuthProvider.GOOGLE, "sub-456"))
                .thenReturn(Optional.of(account));

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        handler.onAuthenticationSuccess(request, response, auth);

        assertEquals("http://localhost:5173/login?error=account_disabled", response.getRedirectedUrl());
        verify(refreshSessionRepository, never()).save(any());
        assertTrue(response.getHeaders(HttpHeaders.SET_COOKIE).isEmpty());
    }

    @Test
    void issuesCookiesAndRedirectsForVerifiedActiveUser() throws Exception {
        Authentication auth = mockOAuth("active@example.com", "sub-789", true);
        UUID userId = UUID.randomUUID();
        User activeUser = new User();
        activeUser.setId(userId);
        activeUser.setEmail("active@example.com");
        activeUser.setStatus(UserStatus.ACTIVE);

        OAuthAccount account = new OAuthAccount();
        account.setUser(activeUser);
        account.setProvider(OAuthProvider.GOOGLE);
        account.setProviderUserId("sub-789");

        Role role = mock(Role.class);
        when(role.getName()).thenReturn("USER");
        UserRole userRole = new UserRole();
        userRole.setUser(activeUser);
        userRole.setRole(role);

        when(oAuthAccountRepository.findByProviderAndProviderUserId(OAuthProvider.GOOGLE, "sub-789"))
                .thenReturn(Optional.of(account));
        when(userRoleRepository.findByUserId(userId)).thenReturn(List.of(userRole));
        when(jwtTokenService.generateAccessToken(userId, "active@example.com", List.of("USER")))
                .thenReturn("jwt-access");
        when(tokenService.generateToken()).thenReturn("raw-refresh");
        when(tokenHashService.hash("raw-refresh")).thenReturn("hashed-refresh");
        when(authCookiesService.createAccessTokenCookie("jwt-access"))
                .thenReturn(ResponseCookie.from("accessToken", "jwt-access").httpOnly(true).build());
        when(authCookiesService.createRefreshTokenCookie("raw-refresh"))
                .thenReturn(ResponseCookie.from("refreshToken", "raw-refresh").httpOnly(true).build());

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();

        handler.onAuthenticationSuccess(request, response, auth);

        assertEquals("http://localhost:5173/", response.getRedirectedUrl());
        assertEquals(2, response.getHeaders(HttpHeaders.SET_COOKIE).size());
        verify(refreshSessionRepository).save(any());
    }

    private Authentication mockOAuth(String email, String sub, Boolean emailVerified) {
        OAuth2User oAuth2User = new DefaultOAuth2User(
                List.of(),
                Map.of("email", email, "sub", sub, "email_verified", emailVerified),
                "sub"
        );
        Authentication authentication = mock(Authentication.class);
        when(authentication.getPrincipal()).thenReturn(oAuth2User);
        return authentication;
    }
}
