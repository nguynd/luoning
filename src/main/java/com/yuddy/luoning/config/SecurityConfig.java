package com.yuddy.luoning.config;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.yuddy.luoning.repository.UserRepository;
import com.yuddy.luoning.security.JwtService;
import com.yuddy.luoning.security.LockedUserCheckingConverter;
import com.yuddy.luoning.security.VideoTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, UserRepository userRepository) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/", "/api/hello", "/error").permitAll()
                        .requestMatchers("/api/auth/**").permitAll()
                        // Anh dai dien cong khai: <img> khong gui token; hien o hoi dap, danh gia, trang khoa hoc
                        .requestMatchers(HttpMethod.GET, "/api/users/*/avatar").permitAll()
                        // IPN do server VNPay goi (khong co JWT): bao ve bang chu ky HMAC trong PaymentService
                        .requestMatchers(HttpMethod.GET, "/api/payments/vnpay/ipn").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/instructor/**").hasAnyRole("INSTRUCTOR", "ADMIN")
                        // Ngan hang cau hoi co dap an: phai dat TRUOC rule GET /api/courses/** permitAll
                        .requestMatchers("/api/courses/*/questions/**").hasAnyRole("INSTRUCTOR", "ADMIN")
                        .requestMatchers("/api/courses/*/exams/*/config").hasAnyRole("INSTRUCTOR", "ADMIN")
                        // Danh sach hoc vien + diem: dat TRUOC rule GET /api/courses/** permitAll
                        .requestMatchers("/api/courses/*/students").hasAnyRole("INSTRUCTOR", "ADMIN")
                        // Token live: hoc vien cung goi bang POST -> dat TRUOC rule POST /api/courses/** (chi giang vien)
                        .requestMatchers("/api/courses/*/live/**").authenticated()
                        // Hoi dap: hoc vien CUNG hoi/tra loi (POST) -> dat TRUOC rule "POST /api/courses/** chi giang vien";
                        // xem cung phai dang nhap -> dat TRUOC rule GET cong khai. Ai la "nguoi trong lop" thi service kiem tra
                        .requestMatchers("/api/courses/*/qna/**").authenticated()
                        // Cap nhat cua khoa: cung la noi dung ben trong lop, giong hoi dap
                        .requestMatchers("/api/courses/*/announcements/**").authenticated()
                        // Cac API thi con lai (hoc vien lam bai) phai dang nhap
                        .requestMatchers("/api/courses/*/exams/**").authenticated()
                        // Tien do la du lieu rieng cua hoc vien -> phai dat TRUOC quy tac GET cong khai ben duoi,
                        // neu khong khach goi duoc vao (jwt null -> loi 500)
                        .requestMatchers(HttpMethod.GET, "/api/courses/*/progress").hasRole("STUDENT")
                        // Danh gia cua chinh minh (xem/sua/xoa): dat TRUOC rule GET cong khai va rule
                        // "PUT /api/courses/** chi giang vien". Danh sach + tong quan danh gia thi cong khai
                        .requestMatchers("/api/courses/*/reviews/me").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.GET, "/api/courses/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/courses/*/enroll").hasRole("STUDENT")
                        // Mua khoa hoc: dat TRUOC rule "POST /api/courses/** chi giang vien"
                        .requestMatchers(HttpMethod.POST, "/api/courses/*/payments").hasRole("STUDENT")
                        // Phai dat TRUOC quy tac "PUT /api/courses/** chi giang vien" ben duoi (khop quy tac dau tien)
                        .requestMatchers(HttpMethod.PUT, "/api/courses/*/lessons/*/progress").hasRole("STUDENT")
                        .requestMatchers(HttpMethod.POST, "/api/courses/**").hasAnyRole("INSTRUCTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/courses/**").hasAnyRole("INSTRUCTOR", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/courses/**").hasAnyRole("INSTRUCTOR", "ADMIN")
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(
                                new LockedUserCheckingConverter(jwtAuthenticationConverter(), userRepository))));
        return http.build();
    }

    // Doc claim "role" trong token thanh authority ROLE_xxx de dung voi
    // hasRole(...)
    private JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName(JwtService.ROLE_CLAIM);
        authorities.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }

    @Bean
    public SecretKey jwtSecretKey(@Value("${app.jwt.secret}") String secret) {
        return new SecretKeySpec(Base64.getDecoder().decode(secret), "HmacSHA256");
    }

    @Bean
    public JwtEncoder jwtEncoder(SecretKey jwtSecretKey) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(jwtSecretKey));
    }

    // Bean nay se duoc dung lai de xac thuc ket noi WebSocket/signaling o phan live
    @Bean
    public JwtDecoder jwtDecoder(SecretKey jwtSecretKey) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(jwtSecretKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();

        // Token video cung chu ky nhung khong duoc dung thay token dang nhap
        OAuth2TokenValidator<Jwt> notVideoToken = jwt -> jwt.getClaim(VideoTokenService.PURPOSE_CLAIM) == null
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Token nay khong dung de goi API", null));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefault(), notVideoToken));
        return decoder;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Cho phep React dev server (Vite) goi API
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:5173"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
