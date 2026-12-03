package com.yuddy.luoning.security;

import com.yuddy.luoning.repository.UserRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.oauth2.jwt.Jwt;

// Chay sau khi token da dung chu ky va con han: hoi DB (1 truy van, 2 cot) xem
// - user co bi khoa khong
// - token co duoc cap TRUOC lan doi mat khau gan nhat khong (doi mat khau = dang xuat moi phien cu)
public class LockedUserCheckingConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final Converter<Jwt, AbstractAuthenticationToken> delegate;
    private final UserRepository userRepository;

    public LockedUserCheckingConverter(Converter<Jwt, AbstractAuthenticationToken> delegate,
            UserRepository userRepository) {
        this.delegate = delegate;
        this.userRepository = userRepository;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        UserRepository.SessionView session = userRepository.findSessionView(CurrentUser.id(jwt))
                .orElseThrow(() -> new BadCredentialsException("Tai khoan khong ton tai"));
        if (Boolean.TRUE.equals(session.getLocked())) {
            // LockedException la AuthenticationException nen Spring tra ve 401
            throw new LockedException("Tai khoan da bi khoa");
        }
        // iat trong JWT chi chinh xac toi GIAY, con passwordChangedAt co ca phan nghin giay:
        // phai cat moc doi ve giay, neu khong token MOI cap ngay sau khi doi (cung giay) cung bi tu choi
        Instant changedAt = session.getPasswordChangedAt();
        Instant issuedAt = jwt.getIssuedAt();
        if (changedAt != null && issuedAt != null && issuedAt.isBefore(changedAt.truncatedTo(ChronoUnit.SECONDS))) {
            throw new CredentialsExpiredException("Mat khau da duoc doi, vui long dang nhap lai");
        }
        return delegate.convert(jwt);
    }
}
