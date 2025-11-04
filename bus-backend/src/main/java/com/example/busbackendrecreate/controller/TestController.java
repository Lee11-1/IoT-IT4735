package com.example.busbackendrecreate.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/test")
public class TestController {

    @GetMapping("/hello")
    public Object hello(){
        return java.util.Map.of("msg", "Hello, authenticated user");
    }
}
