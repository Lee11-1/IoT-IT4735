package com.example.busbackendrecreate.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "refresh_tokens")
public class RefreshToken {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, length = 500)
    private String token;

    private boolean revoked = false;

    private LocalDateTime createdAt = LocalDateTime.now();

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    public Long getId(){return id;}
    public void setId(Long id){this.id=id;}
    public String getToken(){return token;}
    public void setToken(String token){this.token=token;}
    public boolean isRevoked(){return revoked;}
    public void setRevoked(boolean revoked){this.revoked=revoked;}
    public LocalDateTime getCreatedAt(){return createdAt;}
    public void setCreatedAt(LocalDateTime createdAt){this.createdAt=createdAt;}
    public User getUser(){return user;}
    public void setUser(User user){this.user=user;}
}
