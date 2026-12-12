**Bảo mật**

- Chỉ tải component từ đúng domain được phép (`config.domain`, `defaultDomain` hoặc domain của trang). Tên component như `//evil.com/x` bị chặn thay vì kéo HTML lạ vào trang

**Thêm**

- Trick đặt trên `<div>`, `<span>`... tự nhận `tabindex="0"`, `role="button"` và kích hoạt được bằng Enter / Space (`config.keyboard`, mặc định bật)
- `config.timeout` (mặc định 10 giây): tải component quá lâu thì huỷ request và báo lỗi

**Thay đổi**

- Mask chỉ nghe sự kiện chuột khi `config.mask` bật; bật / tắt qua `RC.configure` có hiệu lực ngay

## Nhúng vào trang

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/1.2.0/raccoon-piece.js" integrity="sha384-diHC9nbpocNtTTHskmatELx+XRTzTHaH6/eLOCs700jXPOydmqGD52YN0uPiC2bo" crossorigin="anonymous"></script>
```

Hoặc qua jsDelivr: `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v1.2.0/raccoon-piece.js`
