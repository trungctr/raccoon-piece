**Thêm**

- Đa ngữ: viết `_(0xb12, "ghi chú")` trong component và trang, bản dịch trong `<mã>.lang`. Thứ tự chọn chữ: ngôn ngữ đang dùng, `defaultLang`, rồi chữ ghi chú (báo `RC_NO_TRANSLATION`)
- `RC._()`, `RC.translate()`, `RC.lang()`, `RC.ready()`; cấu hình `langPath`, `lang`, `defaultLang`
- Chỉ dịch giao diện: dữ liệu người dùng, ô nhập liệu, HTML chèn vào sau và `translate="no"` không bao giờ bị dịch. Bản dịch luôn là chữ thường, file `.lang` bị khoá trong `langPath` (`RC_BAD_LANG`)
- `tools/lang.js` (`npm run lang`): liệt kê mã thiếu bản dịch, mã thừa, mã trùng
- Demo: mục "Đa ngữ" với tiếng Việt và tiếng Anh

## Nhúng vào trang

```html
<script src="https://trungctr.github.io/raccoon-piece/releases/3.1.0/raccoon-piece.js" integrity="sha384-uMbch1xau/YSwXiDW6WyiROFHvovC00RDxo9YgPsa65Iu73eef8jfOWJ1KObWrvi" crossorigin="anonymous"></script>
```

Hoặc qua jsDelivr: `https://cdn.jsdelivr.net/gh/trungctr/raccoon-piece@v3.1.0/raccoon-piece.js`
