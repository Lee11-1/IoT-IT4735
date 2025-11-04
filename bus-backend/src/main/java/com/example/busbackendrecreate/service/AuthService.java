package com.example.busbackendrecreate.service;

import com.example.busbackendrecreate.dto.AuthResponse;
import com.example.busbackendrecreate.dto.LoginRequest;
import com.example.busbackendrecreate.dto.RegisterRequest;
import com.example.busbackendrecreate.model.RefreshToken;
import com.example.busbackendrecreate.model.User;
import com.example.busbackendrecreate.repository.RefreshTokenRepository;
import com.example.busbackendrecreate.repository.UserRepository;
import com.example.busbackendrecreate.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepo;
    private final RefreshTokenRepository tokenRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepo, RefreshTokenRepository tokenRepo, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepo = userRepo;
        this.tokenRepo = tokenRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest req) {
        AuthResponse res = new AuthResponse();
        if (userRepo.existsByEmail(req.email)) {
            res.success = false;
            res.message = "Email already registered";
            return res;
        }
        User u = new User();
        u.setFirstName(req.firstName);
        u.setLastName(req.lastName);
        u.setEmail(req.email);
        u.setPassword(passwordEncoder.encode(req.password));
        userRepo.save(u);
        res.success = true;
        return res;
    }

    public AuthResponse login(LoginRequest req) {
        AuthResponse res = new AuthResponse();
        Optional<User> ou = userRepo.findByEmail(req.email);
        if (ou.isEmpty()) {
            res.success = false;
            res.message = "Invalid credentials";
            return res;
        }
        User u = ou.get();
        if (!passwordEncoder.matches(req.password, u.getPassword())) {
            res.success = false;
            res.message = "Invalid credentials";
            return res;
        }
        String access = jwtService.generateAccessToken(u.getEmail());
        String refresh = jwtService.generateRefreshToken(u.getEmail());

        // save refresh token
        RefreshToken rt = new RefreshToken();
        rt.setToken(refresh);
        rt.setUser(u);
        tokenRepo.save(rt);

        res.success = true;
        res.token = access;
        res.refreshToken = refresh;
        return res;
    }

    public AuthResponse refresh(String refreshToken) {
        AuthResponse res = new AuthResponse();
        if (refreshToken == null || !jwtService.validateToken(refreshToken)) {
            res.success = false;
            res.message = "Invalid refresh token";
            return res;
        }
        var opt = tokenRepo.findByToken(refreshToken);
        if (opt.isEmpty() || opt.get().isRevoked()) {
            res.success = false;
            res.message = "Refresh token revoked or not found";
            return res;
        }
        String email = jwtService.extractSubject(refreshToken);
        if (email == null) {
            res.success = false;
            res.message = "Invalid refresh token";
            return res;
        }
        String newAccess = jwtService.generateAccessToken(email);
        res.success = true;
        res.token = newAccess;
        return res;
    }

    public AuthResponse logout(String refreshToken) {
        AuthResponse res = new AuthResponse();
        if (refreshToken == null) {
            res.success = true;
            res.message = "No token provided";
            return res;
        }
        var opt = tokenRepo.findByToken(refreshToken);
        if (opt.isPresent()) {
            RefreshToken rt = opt.get();
            rt.setRevoked(true);
            tokenRepo.save(rt);
        }
        res.success = true;
        res.message = "Logged out";
        return res;
    }
}
