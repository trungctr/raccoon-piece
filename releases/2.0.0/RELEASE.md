**Thay đổi mặc định** (xem mục "Nâng cấp từ 1.x lên 2.0" trong README)

- `{{khoá}}` tự mã hoá HTML (`escape: true`); thêm `{{{khoá}}}` để chèn nguyên HTML
- Cache mặc định chỉ trong bộ nhớ của trang (`cache: 'memory'`); `cache: 'local'` để cất vào localStorage như trước
- Mask mặc định tắt (`mask: false`)
- Không tự tạo hàm global addComponent, fetchComponent, observation, invoke và không nhận comptTarget / comptAbout; gọi `RC.legacy()` để bật lại

**Thêm**

- `RC.legacy()`: chế độ tương thích 1.x
- Đánh dấu `@deprecated` cho các tên cũ trong file kiểu TypeScript

## Nhúng vào trang

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/2.0.0/raccoon-piece.js" integrity="sha384-9WSdzgYymgtvr9dlO7zPGyP9qic47/GUoXkfoNydsV9smT7JoDz3h+siKWbFisNH" crossorigin="anonymous"></script>
```

Hoặc qua jsDelivr: `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v2.0.0/raccoon-piece.js`
