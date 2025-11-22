package db;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DatabaseConnection {

    // 1. Thông tin cấu hình database
    // Cấu trúc URL: jdbc:postgresql://[host]:[port]/[database_name]
    private static final String JDBC_URL = "jdbc:postgresql://localhost:5432/BusBoardingTrackerDB";
    private static final String USER = "postgres"; // Mặc định thường là postgres
    private static final String PASSWORD = "admin";

    public static void main(String[] args) {

        System.out.println("Đang kết nối đến PostgreSQL...");

        // 2. Tạo kết nối
        try (Connection connection = DriverManager.getConnection(JDBC_URL, USER, PASSWORD)) {

            if (connection != null) {
                System.out.println("Kết nối thành công!");

                // Tại đây bạn có thể thực hiện các câu lệnh SQL (SELECT, INSERT, v.v.)
                System.out.println("Schema hiện tại: " + connection.getSchema());
            } else {
                System.out.println("Kết nối thất bại!");
            }

        } catch (SQLException e) {
            System.err.println("Lỗi kết nối: " + e.getMessage());
            e.printStackTrace();
        }
    }
}