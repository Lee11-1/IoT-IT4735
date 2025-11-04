package com.example.busbackendrecreate.controller;

import com.example.busbackendrecreate.dto.AuthResponse;
import com.example.busbackendrecreate.dto.LoginRequest;
import com.example.busbackendrecreate.dto.RefreshRequest;
import com.example.busbackendrecreate.dto.RegisterRequest;
import com.example.busbackendrecreate.service.AuthService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    private final AuthService authService;
    public AuthController(AuthService authService){this.authService=authService;}

    @PostMapping("/register")
    public AuthResponse register(@RequestBody RegisterRequest req){
        return authService.register(req);
    }

    @PostMapping("/login")
    public AuthResponse login(@RequestBody LoginRequest req){
        return authService.login(req);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@RequestBody RefreshRequest req){
        return authService.refresh(req.refreshToken);
    }

    @PostMapping("/logout")
    public AuthResponse logout(@RequestBody RefreshRequest req){
        return authService.logout(req.refreshToken);
    }
}
