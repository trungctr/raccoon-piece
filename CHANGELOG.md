# Nhật ký thay đổi

## 3.1.0

**Thêm**

- Đa ngữ: viết `_(0xb12, "ghi chú")` trong component và trang, bản dịch trong `<mã>.lang`. Thứ tự chọn chữ: ngôn ngữ đang dùng, `defaultLang`, rồi chữ ghi chú (báo `RC_NO_TRANSLATION`)
- `RC._()`, `RC.translate()`, `RC.lang()`, `RC.ready()`; cấu hình `langPath`, `lang`, `defaultLang`
- Chỉ dịch giao diện: dữ liệu người dùng, ô nhập liệu, HTML chèn vào sau và `translate="no"` không bao giờ bị dịch. Bản dịch luôn là chữ thường, file `.lang` bị khoá trong `langPath` (`RC_BAD_LANG`)
- `tools/lang.js` (`npm run lang`): liệt kê mã thiếu bản dịch, mã thừa, mã trùng
- Demo: mục "Đa ngữ" với tiếng Việt và tiếng Anh

## 3.0.0

**Bảo mật** (xem mục "Nâng cấp từ 2.x lên 3.0" trong README)

- Tin cậy theo nguồn gốc: chỉ HTML gốc của trang, HTML do `RC.drop` / `RC.swap` tạo ra và HTML được `RC.trust()` mới gọi được Trick và góp `data-*` vào `detail`. HTML lạ (bình luận, nội dung AI sinh ra...) có `data-rc-trick` bị bỏ qua và báo `RC_UNTRUSTED`. Không có tuỳ chọn tắt
- `wash` hiểu vị trí trong HTML: thuộc tính URL không nhận `javascript:`, `vbscript:`... (thành `#rc-blocked`); `{{khoá}}` trong `on*`, giá trị không nháy hoặc trong thẻ báo lỗi `RC_UNSAFE_TEMPLATE`

**Thêm**

- `RC.trust(node)`, `RC.tricks()`, `RC.perform(name, detail)`: tin cậy HTML của bạn, liệt kê và gọi Trick bằng code (làm tool cho AI agent)
- Mã lỗi cố định `error.code` (`RC_NAME_BLOCKED`, `RC_TIMEOUT`, `RC_HTTP`...)
- `llms.txt`: tài liệu API ngắn bằng tiếng Anh cho AI

**Thay đổi**

- Component được dựng trong `<template>` rồi mới chèn, thay cho `insertAdjacentHTML`

## 2.2.0

**Bảo mật** (xem mục "Nâng cấp từ 2.1 lên 2.2" trong README)

- Component chỉ được tải từ bên trong `componentPath`, không có tuỳ chọn tắt. Tên có `..`, `/` ở đầu, `?`, `#`, `%`, `\`, `:`, khoảng trắng hoặc không phải chuỗi bị chặn trước khi tải. Trước đây tên như `../uploads/x` vẫn qua được vì cùng domain
- Chặn cả khi server chuyển hướng component ra ngoài thư mục

**Thêm**

- `allow`: danh sách component / thư mục con được phép, dùng trong `RC.configure()` hoặc `RC.den()`. Danh sách của den được khoá lại khi tạo
- Cách viết ngắn `RC.den('admin/', 'shared/button')`: den chỉ tải được các thư mục / component được liệt kê

## 2.1.0

**Thêm**

- `RC.den(options)`: tạo hang riêng cho từng khu vực của trang lớn, mỗi hang có `domain`, `componentPath`, `cache`, `cacheVersion`, `escape`, `timeout`... riêng; `den.cleanDen()` chỉ dọn hang của mình. Lỗi trong den có thêm `info.den`
- README: cách chia khu vực trên bản 2.0 (thư mục con, đổi cấu hình trước khi thả, tiền tố tên Trick)

**Sửa**

- Đổi `cacheVersion` chỉ bỏ cache cũ của chính den đó, không xoá cache của den khác. Key cache đổi thành `tiền tố + tên den | phiên bản | URL`; cache kiểu cũ của bản 2.0 được dọn một lần

## 2.0.0

**Thay đổi mặc định** (xem mục "Nâng cấp từ 1.x lên 2.0" trong README)

- `{{khoá}}` tự mã hoá HTML (`escape: true`); thêm `{{{khoá}}}` để chèn nguyên HTML
- Cache mặc định chỉ trong bộ nhớ của trang (`cache: 'memory'`); `cache: 'local'` để cất vào localStorage như trước
- Mask mặc định tắt (`mask: false`)
- Không tự tạo hàm global addComponent, fetchComponent, observation, invoke và không nhận comptTarget / comptAbout; gọi `RC.legacy()` để bật lại

**Thêm**

- `RC.legacy()`: chế độ tương thích 1.x
- Đánh dấu `@deprecated` cho các tên cũ trong file kiểu TypeScript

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
