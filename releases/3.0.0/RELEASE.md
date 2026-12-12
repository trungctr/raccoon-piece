**Bảo mật** (xem mục "Nâng cấp từ 2.x lên 3.0" trong README)

- Tin cậy theo nguồn gốc: chỉ HTML gốc của trang, HTML do `RC.drop` / `RC.swap` tạo ra và HTML được `RC.trust()` mới gọi được Trick và góp `data-*` vào `detail`. HTML lạ (bình luận, nội dung AI sinh ra...) có `data-rc-trick` bị bỏ qua và báo `RC_UNTRUSTED`. Không có tuỳ chọn tắt
- `wash` hiểu vị trí trong HTML: thuộc tính URL không nhận `javascript:`, `vbscript:`... (thành `#rc-blocked`); `{{khoá}}` trong `on*`, giá trị không nháy hoặc trong thẻ báo lỗi `RC_UNSAFE_TEMPLATE`

**Thêm**

- `RC.trust(node)`, `RC.tricks()`, `RC.perform(name, detail)`: tin cậy HTML của bạn, liệt kê và gọi Trick bằng code (làm tool cho AI agent)
- Mã lỗi cố định `error.code` (`RC_NAME_BLOCKED`, `RC_TIMEOUT`, `RC_HTTP`...)
- `llms.txt`: tài liệu API ngắn bằng tiếng Anh cho AI

**Thay đổi**

- Component được dựng trong `<template>` rồi mới chèn, thay cho `insertAdjacentHTML`

## Nhúng vào trang

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/3.0.0/raccoon-piece.js" integrity="sha384-Z6SchIgOrfBmGhXEGFJuJCoZt5rg+UemFcZi41/GrqDqw5I/p5JXB5cYZ3TFYAPg" crossorigin="anonymous"></script>
```

Hoặc qua jsDelivr: `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v3.0.0/raccoon-piece.js`
