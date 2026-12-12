**Thêm**

- `RC.den(options)`: tạo hang riêng cho từng khu vực của trang lớn, mỗi hang có `domain`, `componentPath`, `cache`, `cacheVersion`, `escape`, `timeout`... riêng; `den.cleanDen()` chỉ dọn hang của mình. Lỗi trong den có thêm `info.den`
- README: cách chia khu vực trên bản 2.0 (thư mục con, đổi cấu hình trước khi thả, tiền tố tên Trick)

**Sửa**

- Đổi `cacheVersion` chỉ bỏ cache cũ của chính den đó, không xoá cache của den khác. Key cache đổi thành `tiền tố + tên den | phiên bản | URL`; cache kiểu cũ của bản 2.0 được dọn một lần

## Nhúng vào trang

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/2.1.0/raccoon-piece.js" integrity="sha384-fSPZaNKfXxN7xIED7zYiFDK0AK3nv6xHEed4+K0eVEuKympLDa89+GD6B1kA5ine" crossorigin="anonymous"></script>
```

Hoặc qua jsDelivr: `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v2.1.0/raccoon-piece.js`
