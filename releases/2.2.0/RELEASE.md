**Bảo mật** (xem mục "Nâng cấp từ 2.1 lên 2.2" trong README)

- Component chỉ được tải từ bên trong `componentPath`, không có tuỳ chọn tắt. Tên có `..`, `/` ở đầu, `?`, `#`, `%`, `\`, `:`, khoảng trắng hoặc không phải chuỗi bị chặn trước khi tải. Trước đây tên như `../uploads/x` vẫn qua được vì cùng domain
- Chặn cả khi server chuyển hướng component ra ngoài thư mục

**Thêm**

- `allow`: danh sách component / thư mục con được phép, dùng trong `RC.configure()` hoặc `RC.den()`. Danh sách của den được khoá lại khi tạo
- Cách viết ngắn `RC.den('admin/', 'shared/button')`: den chỉ tải được các thư mục / component được liệt kê

## Nhúng vào trang

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/2.2.0/raccoon-piece.js" integrity="sha384-iGxptJWa7YEoDPBWrQ6eZvdn/YGWZPpg+/z3jmoNczSK2UC8Zmo75n2heS9eo8Wx" crossorigin="anonymous"></script>
```

Hoặc qua jsDelivr: `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v2.2.0/raccoon-piece.js`
