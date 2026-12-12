# Nhật ký thay đổi

## 1.2.0

**Bảo mật**

- Chỉ tải component từ đúng domain được phép (`config.domain`, `defaultDomain` hoặc domain của trang). Tên component như `//evil.com/x` bị chặn thay vì kéo HTML lạ vào trang

**Thêm**

- Trick đặt trên `<div>`, `<span>`... tự nhận `tabindex="0"`, `role="button"` và kích hoạt được bằng Enter / Space (`config.keyboard`, mặc định bật)
- `config.timeout` (mặc định 10 giây): tải component quá lâu thì huỷ request và báo lỗi

**Thay đổi**

- Mask chỉ nghe sự kiện chuột khi `config.mask` bật; bật / tắt qua `RC.configure` có hiệu lực ngay

## 1.1.0

**Thêm**

- `RC.drop` / `RC.swap` nhận mảng dữ liệu: mỗi phần tử thành 1 bản component
- Template hỗ trợ khoá lồng nhau `{{user.name}}` và cho phép khoảng trắng `{{ name }}`
- `RC.trick` / `RC.instinct` trả về hàm `off()` để gỡ; thêm `RC.forget(name)`
- Cảnh báo khi đăng ký trùng tên Trick / Instinct
- Hỗ trợ node nằm trong Shadow DOM (mode `open`)
- File kiểu TypeScript `raccoon-piece.d.ts`, `package.json`, dùng được với bundler (`import RC from 'raccoon-piece'`)
- Bộ test chạy bằng Chrome headless (`npm test`) và CI GitHub Actions

**Thay đổi**

- Thuộc tính không tìm thấy không còn là `'n/a'` mà là `undefined` trong `detail`; `RC.climb` trả về `null`. Tên cũ `observation` vẫn trả về `'n/a'`
- Giá trị `null` / `undefined` trong dữ liệu được đổ thành chuỗi rỗng thay vì chữ `null` / `undefined`
- Paw không còn gọi `stopPropagation()`: listener khác (kể cả trên `window`) vẫn nhận được sự kiện
- Leo cây DOM tính cả thẻ `<body>`

## 1.0.0

- Phát hành đầu tiên: Den (`drop`, `swap`, `forage`, `wash`, `cleanDen`) và Paw (`trick`, `instinct`, `climb`, `paw`, `mask`, `wake`, `sleep`)
- Cô lập lỗi, `onError`, cache theo phiên bản và URL, chèn đúng thứ tự gọi
