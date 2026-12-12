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

## Nhúng vào trang

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/1.1.0/raccoon-piece.js" integrity="sha384-7JkV41owsQveItoHFR4hOE+xY4j6aEAtVPJEtIWUN/yq34WaVfEVdLAjXwNjtrpO" crossorigin="anonymous"></script>
```

Hoặc qua jsDelivr: `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v1.1.0/raccoon-piece.js`
