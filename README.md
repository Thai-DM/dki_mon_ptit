# dki_mon_ptit

Ứng dụng web hỗ trợ xếp lịch và đăng ký tín chỉ PTIT (hỗ trợ dữ liệu `tkb_ptit.json` và bảng HTML từ cổng đào tạo).

## Tính năng
- **Hiển thị thời khóa biểu trực quan**: Xem tổng quan cả kỳ hoặc từng tuần học, hỗ trợ tiết 1–14 (khung giờ chuẩn 07:00 → 18:50 và tiết tối 19:00 → 20:50).
- **Phát hiện trùng lịch theo ngày học thực tế**: Không báo trùng nhầm đối với các buổi học lệch tuần / lệch ngày.
- **Lọc môn học thông minh**: Tìm theo mã môn, tên môn, giảng viên, phòng học; lọc theo cơ sở, lớp sinh viên, thứ và ẩn nhóm trùng lịch.
- **Tự động xếp lịch**: Tìm tổ hợp không trùng lịch theo ràng buộc ngày nghỉ, cơ sở ưu tiên, tránh ca sáng/chiều/tối, tối ưu ít ngày đi học và ít tiết trống.
- **Nhập / Xuất dữ liệu**: Hỗ trợ upload file `.json`, dán JSON từ cổng đào tạo, sao chép mã đăng ký và xuất lịch `.ics` (Google Calendar).

## Chạy local
```bash
npm install
npm run dev
```

## Build & Deploy Vercel
```bash
npm run build
```
Repo đã cấu hình sẵn `vercel.json` cho Vite (`npm run build` → `dist`). Chỉ cần import repository trên Vercel để deploy tự động.
