# Sử dụng Node.js phiên bản nhẹ (Alpine)
FROM node:18-alpine

# Tạo thư mục làm việc trong container
WORKDIR /app

# Copy file package để cài thư viện trước (tối ưu cache)
COPY package*.json ./

# Cài đặt thư viện
RUN npm install

# Copy toàn bộ code vào
COPY . .

# Mở port 3000 (Port phổ biến của Node)
EXPOSE 3000

# Chạy lệnh start (được định nghĩa trong package.json) hoặc chạy trực tiếp
CMD ["node", "server.js"]